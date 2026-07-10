const { Router } = require('express');
const QRCode = require('qrcode');
const { PrismaClient } = require('@prisma/client');
const { authMiddleware } = require('../../middleware/auth');
const { PLAN_CONFIG } = require('../../utils/plans');
const { gerarPixBRCode, gerarTxid } = require('../../utils/pix');

const router = Router();
const prisma = new PrismaClient();

const PIX_KEY = process.env.PIX_KEY || 'chave@exemplo.com';
const MERCHANT_NAME = process.env.PIX_MERCHANT_NAME || 'Cronos Analytics';
const MERCHANT_CITY = process.env.PIX_MERCHANT_CITY || 'Sao Paulo';

router.post('/generate', authMiddleware, async (req, res) => {
  try {
    const { plan } = req.body;
    if (!plan || !PLAN_CONFIG[plan] || plan === 'FREE') {
      return res.status(400).json({ error: 'Plano inválido para pagamento' });
    }

    const planConfig = PLAN_CONFIG[plan];
    const amount = planConfig.priceMonth;
    const txid = gerarTxid();

    const pixCode = gerarPixBRCode({
      pixKey: PIX_KEY,
      merchantName: MERCHANT_NAME,
      merchantCity: MERCHANT_CITY,
      amount,
      txid,
    });

    const qrBase64 = await QRCode.toDataURL(pixCode, {
      width: 300,
      margin: 2,
      color: { dark: '#000000', light: '#ffffff' },
    });

    const payment = await prisma.payment.create({
      data: {
        userId: req.user.id,
        plan,
        amount,
        status: 'PENDING',
        txid,
        pixCode,
      },
    });

    res.json({
      paymentId: payment.id,
      txid,
      pixCode,
      qrCode: qrBase64,
      amount,
      plan,
      expiresIn: 3600,
    });
  } catch (err) {
    console.error('Pix generate error:', err);
    res.status(500).json({ error: 'Erro ao gerar pagamento' });
  }
});

router.get('/status/:paymentId', authMiddleware, async (req, res) => {
  try {
    const payment = await prisma.payment.findFirst({
      where: { id: req.params.paymentId, userId: req.user.id },
    });
    if (!payment) {
      return res.status(404).json({ error: 'Pagamento não encontrado' });
    }
    res.json({
      id: payment.id,
      status: payment.status,
      plan: payment.plan,
      amount: payment.amount,
      createdAt: payment.createdAt,
      confirmedAt: payment.confirmedAt,
    });
  } catch (err) {
    console.error('Payment status error:', err);
    res.status(500).json({ error: 'Erro ao verificar pagamento' });
  }
});

router.post('/confirm/:paymentId', async (req, res) => {
  try {
    const { secret } = req.body;
    if (secret !== process.env.ADMIN_SECRET && process.env.ADMIN_SECRET) {
      return res.status(403).json({ error: 'Não autorizado' });
    }

    const payment = await prisma.payment.findUnique({
      where: { id: req.params.paymentId },
    });
    if (!payment) {
      return res.status(404).json({ error: 'Pagamento não encontrado' });
    }
    if (payment.status !== 'PENDING') {
      return res.status(400).json({ error: 'Pagamento já processado' });
    }

    await prisma.payment.update({
      where: { id: payment.id },
      data: { status: 'CONFIRMED', confirmedAt: new Date() },
    });

    await prisma.user.update({
      where: { id: payment.userId },
      data: { plan: payment.plan },
    });

    res.json({ message: 'Pagamento confirmado e plano atualizado' });
  } catch (err) {
    console.error('Payment confirm error:', err);
    res.status(500).json({ error: 'Erro ao confirmar pagamento' });
  }
});

router.get('/admin/pending', async (req, res) => {
  try {
    const { secret } = req.query;
    if (secret !== process.env.ADMIN_SECRET) {
      return res.status(403).json({ error: 'Não autorizado' });
    }
    const payments = await prisma.payment.findMany({
      where: { status: 'PENDING' },
      include: { user: { select: { id: true, name: true, email: true, plan: true } } },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    res.json({ payments });
  } catch (err) {
    console.error('Admin list error:', err);
    res.status(500).json({ error: 'Erro ao listar pagamentos' });
  }
});

router.get('/pending', authMiddleware, async (req, res) => {
  try {
    const payments = await prisma.payment.findMany({
      where: { userId: req.user.id, status: 'PENDING' },
      orderBy: { createdAt: 'desc' },
      take: 10,
    });
    res.json({ payments });
  } catch (err) {
    res.status(500).json({ error: 'Erro ao listar pagamentos' });
  }
});

module.exports = router;
