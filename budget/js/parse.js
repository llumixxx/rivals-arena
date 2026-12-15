// 결제 문자 인식 + 자동 분류
window.BD = window.BD || {};

(function () {
  const AMT_RE = /(-?\d{1,3}(?:,\d{3})+|-?\d+)\s*원/g;
  const DT_RE = /(\d{1,2})[\/.\-](\d{1,2})\s*(\d{1,2}):(\d{2})/;
  const JUNK = /(\[?Web\s*발신\]?|\[?해외\s*발신\]?|\[?국제\s*발신\]?)/gi;

  function cardOf(text) {
    for (const c of BD.CARDS) if (text.includes(c)) return c.replace(/^KB국민$/, 'KB국민').replace(/^비씨$/, 'BC');
    return '';
  }

  // 누적/잔액/한도 뒤에 붙은 금액은 결제 금액이 아님
  function pickAmount(text) {
    let m; AMT_RE.lastIndex = 0;
    while ((m = AMT_RE.exec(text))) {
      const before = text.slice(Math.max(0, m.index - 6), m.index);
      if (/(누적|잔액|한도|잔고|합계|사용가능)\s*:?\s*$/.test(before)) continue;
      const n = parseInt(m[1].replace(/,/g, ''), 10);
      if (n > 0 || n < 0) return { n: Math.abs(n), idx: m.index, len: m[0].length };
    }
    // KB 체크카드 출금 형식: 숫자만 있는 줄
    const lines = text.split('\n');
    for (const l of lines) {
      const t = l.trim();
      if (/^\d{1,3}(,\d{3})+$/.test(t) || /^\d{3,7}$/.test(t)) return { n: parseInt(t.replace(/,/g, ''), 10), idx: text.indexOf(t), len: t.length };
    }
    return null;
  }

  function isNoiseLine(l) {
    const t = l.trim();
    if (!t) return true;
    if (/\*/.test(t) && t.length <= 8) return true;                // 김*진, 김*진님
    if (/^[\d\-\*]+$/.test(t)) return true;                           // 801*-*-*** 같은 계좌
    if (/(승인|출금|취소|일시불|할부|누적|잔액|체크|신용|개월|사용|님$)/.test(t) && t.length < 22) {
      // 승인/일시불 같은 정보 줄. 가게 이름에 '체크'가 들어가는 경우는 드물어 무시
      return true;
    }
    if (DT_RE.test(t) && t.replace(DT_RE, '').trim().length < 2) return true;
    if (/^-?[\d,]+\s*원/.test(t) && t.replace(AMT_RE, '').replace(/[()\s]|일시불|할부\d*개월/g, '').length < 2) return true;
    return false;
  }

  function cleanMerchant(s) {
    return s
      .replace(/(총|월)?\s*누적\s*:?\s*[\d,]+\s*원?.*/g, '')
      .replace(/잔액\s*:?\s*[\d,]+\s*원?.*/g, '')
      .replace(AMT_RE, '')
      .replace(/\((일시불|할부[^)]*|\d+개월)\)/g, '')
      .replace(/일시불|할부\s*\d*\s*개월?/g, '')
      .replace(/^[\s:\-|,]+|[\s:\-|,]+$/g, '')
      .trim();
  }

  BD.parseSms = function (raw, now) {
    now = now || new Date();
    let text = String(raw || '').replace(/\r/g, '').replace(JUNK, '').trim();
    if (!text) return { ok: false, why: '빈 문자' };
    const isCancel = /취소/.test(text) && !/취소\s*가능/.test(text);
    if (/입금/.test(text) && !/(승인|출금|결제)/.test(text)) return { ok: false, why: '입금 문자는 제외했어' };
    if (/(USD|US\$|EUR|JPY|달러)/i.test(text) && !/원/.test(text)) return { ok: false, why: '해외 결제는 원화 금액이 없어서 직접 입력해줘' };

    const amt = pickAmount(text);
    if (!amt) return { ok: false, why: '금액을 못 찾았어' };

    // 날짜
    let when = new Date(now);
    const dm = text.match(DT_RE);
    if (dm) {
      const mo = +dm[1], d = +dm[2], h = +dm[3], mi = +dm[4];
      when = new Date(now.getFullYear(), mo - 1, d, h, mi);
      if (when - now > 2 * 86400000) when.setFullYear(when.getFullYear() - 1);
    }

    // 가게: 날짜·시간 뒤쪽 글자 → 없으면 정보 줄이 아닌 줄
    let merchant = '';
    if (dm) {
      const after = text.slice(text.indexOf(dm[0]) + dm[0].length);
      const firstLine = after.split('\n').map(s => cleanMerchant(s)).find(s => s && !isNoiseLine(s));
      if (firstLine) merchant = firstLine;
    }
    if (!merchant) {
      const card = cardOf(text);
      const cand = text.split('\n')
        .map(l => l.trim())
        .filter(l => !isNoiseLine(l))
        .map(l => cleanMerchant(card ? l.replace(new RegExp(card + '[가-힣A-Za-z]*'), '') : l))
        .filter(l => l && l.length >= 2 && !DT_RE.test(l));
      merchant = cand[cand.length - 1] || '';
    }
    merchant = merchant.replace(/\s{2,}/g, ' ').slice(0, 40) || '알 수 없음';

    return {
      ok: true,
      amount: isCancel ? -amt.n : amt.n,
      merchant,
      card: cardOf(text),
      at: when.getTime(),
      cancel: isCancel,
    };
  };

  // 여러 문자를 한 번에: 빈 줄 또는 [Web발신] 기준으로 나누기
  BD.splitSms = function (raw) {
    const t = String(raw || '').replace(/\r/g, '');
    let parts = t.split(/(?=\[(?:Web|해외|국제)\s*발신\])/i).map(s => s.trim()).filter(Boolean);
    if (parts.length <= 1) parts = t.split(/\n\s*\n/).map(s => s.trim()).filter(Boolean);
    return parts;
  };

  BD.categorize = function (merchant, learned) {
    const m = String(merchant || '');
    if (learned && learned[m]) return learned[m];
    const up = m.toUpperCase();
    for (const [cat, keys] of BD.RULES) {
      for (const k of keys) if (up.includes(k.toUpperCase())) return cat;
    }
    return '기타';
  };
})();
