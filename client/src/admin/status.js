export const STATUS_OPTIONS = [
  { id: 'novo', label: 'novo' },
  { id: 'aguardando_pagamento', label: 'aguardando pagamento' },
  { id: 'pago', label: 'pago' },
  { id: 'em_producao', label: 'em produção' },
  { id: 'enviado', label: 'enviado' },
  { id: 'concluido', label: 'concluído' },
  { id: 'cancelado', label: 'cancelado' },
];

export const statusLabel = (id) => STATUS_OPTIONS.find((option) => option.id === id)?.label || id;
