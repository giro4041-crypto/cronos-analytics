const { Router } = require('express');
const { PLAN_CONFIG } = require('../../utils/plans');
const { authMiddleware } = require('../../middleware/auth');
const { PrismaClient } = require('@prisma/client');

const router = Router();
const prisma = new PrismaClient();

router.get('/', (req, res) => {
  res.json({ plans: PLAN_CONFIG });
});

router.post('/upgrade', authMiddleware, async (req, res) => {
  try {
    const { plan } = req.body;
    if (!plan || !PLAN_CONFIG[plan]) {
      return res.status(400).json({ error: 'Plano inválido' });
    }
    const user = await prisma.user.update({
      where: { id: req.user.id },
      data: { plan },
    });
    const { password, ...userData } = user;
    res.json({ user: userData });
  } catch (err) {
    console.error('Upgrade error:', err);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

module.exports = router;
