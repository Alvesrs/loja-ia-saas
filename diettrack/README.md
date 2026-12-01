# DietTrack AI

Aplicação PWA independente criada dentro do repositório original, sem alterar a aplicação SaintsAI/Órbita. O trabalho está isolado na branch `diettrack-ai`.

## Rodar localmente

Requer Node.js 22+.

```bash
cd diettrack
GEMINI_API_KEY="sua-chave" node server.js
```

Abra `http://localhost:4173`.

## Variáveis de ambiente

- `GEMINI_API_KEY` — chave do Gemini, mantida somente no servidor.
- `GEMINI_MODEL` — opcional; padrão `gemini-2.5-flash`.
- `PORT` — opcional; padrão `4173`.

## Estado atual

- PWA responsiva com dashboard de calorias, macros, açúcar e água.
- Chat Gemini com extração estruturada de refeições e hidratação.
- Registros armazenados localmente no dispositivo (localStorage).
- Endpoint de saúde em `/api/health`.
- API Gemini protegida no backend; a chave nunca é enviada ao navegador.

## Próximas etapas

Persistência em conta/banco de dados, autenticação, metas individualizadas, histórico e gráficos semanais, revisão das estimativas nutricionais e testes de integração. O dashboard ainda usa metas iniciais editáveis, não recomendações clínicas.
