const { Router } = require('express');
const https = require('https');

const router = Router();

const APIS = {
  '/crash': 'https://api.core.public.tipminer.com/v1/crash/rounds/d1b870e8-57d9-46a3-99b1-d454df9dea21/history',
  '/spaceman': 'https://api.core.public.tipminer.com/v1/crash/rounds/019dcf53-6685-72ff-98b0-9e2669686cc0/history',
  '/aviator': 'https://api.core.public.tipminer.com/v1/crash/rounds/48323e32-3590-4e2f-b6fe-09d5fbc811c9/history',
  '/double': 'https://api.core.public.tipminer.com/v1/double/rounds/6ee2f33f-7dbf-40ae-b01c-b05368c806ba/history',
  '/bac-bo': 'https://api.core.public.tipminer.com/v1/bac-bo/rounds/cc71e81d-8b56-4868-91c7-7224be543dce/history',
};

function proxyApi(url, res) {
  https.get(url, { headers: { 'User-Agent': 'Mozilla/5.0' } }, (apiRes) => {
    let data = '';
    apiRes.on('data', chunk => data += chunk);
    apiRes.on('end', () => {
      res.writeHead(apiRes.statusCode, {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
      });
      res.end(data);
    });
  }).on('error', (e) => {
    res.status(500).json({ error: e.message });
  });
}

router.get('/:name', (req, res) => {
  const path = '/' + req.params.name;
  const apiUrl = APIS[path];

  if (!apiUrl) {
    return res.status(404).json({ error: 'API not found' });
  }

  const url = new URL(apiUrl);
  url.searchParams.set('limit', 200);
  url.searchParams.set('timezone', 'America/Sao_Paulo');
  proxyApi(url.toString(), res);
});

module.exports = router;
