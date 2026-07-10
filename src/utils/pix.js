const crypto = require('crypto');

const GUI = 'br.gov.bcb.pix';

function pad2(v) { return String(Math.round(v * 100)).padStart(2, '0'); }

function emvField(id, value) {
  const len = String(value.length).padStart(2, '0');
  return id + len + value;
}

function crc16CCITT(data) {
  let crc = 0xFFFF;
  for (let i = 0; i < data.length; i++) {
    crc ^= data.charCodeAt(i);
    for (let j = 0; j < 8; j++) {
      if (crc & 0x0001) { crc = (crc >> 1) ^ 0x8408; }
      else { crc = crc >> 1; }
    }
  }
  return String((crc & 0xFFFF).toString(16).toUpperCase()).padStart(4, '0');
}

function gerarPixBRCode({ pixKey, merchantName, merchantCity, amount, txid }) {
  const merchantAccountInfo =
    emvField('00', GUI) +
    emvField('01', pixKey);

  const additionalData =
    emvField('05', txid);

  const payload =
    emvField('00', '01') +
    emvField('26', merchantAccountInfo) +
    emvField('52', '0000') +
    emvField('53', '986') +
    emvField('54', amount.toFixed(2)) +
    emvField('58', 'BR') +
    emvField('59', merchantName.toUpperCase().slice(0, 25)) +
    emvField('60', merchantCity.toUpperCase().slice(0, 15)) +
    emvField('62', additionalData) +
    '6304';

  const crc = crc16CCITT(payload);
  return payload + crc;
}

function gerarTxid() {
  return 'CRONOS' + Date.now().toString(36).toUpperCase() + crypto.randomBytes(4).toString('hex').toUpperCase();
}

module.exports = { gerarPixBRCode, gerarTxid };
