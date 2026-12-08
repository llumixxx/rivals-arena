// 시험용 로컬 PeerJS 서버 (공용 서버 대신)
const { PeerServer } = require('/tmp/pk/node_modules/peer');
PeerServer({ port: 9000, host: '127.0.0.1', path: '/' });
console.log('peer server on 9000');
