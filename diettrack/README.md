# DietTrack AI

Aplicação PWA independente criada dentro do repositório original, sem alterar a aplicação SaintsAI/Órbita. O trabalho está isolado na branch `diettrack-ai`.

## Rodar localmente

Requer Node.js 22+.

```bash
cd diettrack
npm start
```

Para habilitar a IA, configure `GEMINI_API_KEY` no ambiente antes de iniciar:

```bash
GEMINI_API_KEY="sua-chave" npm start
```

Abra `http://localhost:4173`.

## Deploy independente no Railway

Crie um novo serviço apontando para este repositório e selecione a branch `diettrack-ai`. Configure **Root Directory** como `/diettrack`. O Railway detectará o `package.json` e executará `npm start`.

Defina no serviço:
- `GEMINI_API_KEY` — chave do Gemini, mantida somente no servidor.
- `GEMINI_MODEL` — opcional; padrão `gemini-2.5-flash`.
- `PORT` — fornecida automaticamente pelo Railway.

Não conecte esse serviço ao serviço de produção do Órbita. É um serviço separado.

## O que já existe

- Dashboard responsivo com calorias, meta de consumo, saldo energético estimado a partir do gasto diário total informado, macros, açúcar e hidratação.
- Registro de peso corporal com gráfico dos últimos registros.
- Chat no backend com Gemini para estimar e registrar alimentos, água e atividade.
- Edição e remoção de registros alimentares.
- Exportação e restauração manual de backup JSON dos registros locais, com validação do arquivo antes da importação.
- Histórico local de até 60 dias e gráfico de calorias dos últimos 7 dias.
- PWA instalável com ícone e cache básico offline.
- Endpoint de saúde em `/api/health`.

## Limitações atuais

- Os registros de alimentação, hidratação e peso ficam no armazenamento local do navegador, com retenção de até 60 dias. Não sincronizam entre aparelhos e podem ser perdidos se os dados do navegador forem apagados.
- O saldo energético só é calculado depois de informar uma estimativa do gasto energético total diário. Calorias de exercício registradas pela IA são mostradas separadamente e não são somadas automaticamente ao gasto total.
- Ainda não há login, banco de dados na nuvem, histórico de peso nem validação nutricional por base oficial.
- A IA ainda precisa ser testada com uma chave Gemini real.
- As metas de macros são valores iniciais no front-end, não recomendações clínicas.
