#!/bin/bash
echo "=== Instalando dependencias ==="
npm install

echo "=== Gerando Prisma ==="
npx prisma generate

echo "=== Sincronizando banco ==="
npx prisma db push

echo "=== Iniciando servidor ==="
node src/index.js
