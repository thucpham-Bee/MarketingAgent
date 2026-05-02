# Email Marketing Studio

MVP local cho quy trinh:

1. Dan email marketing goc hoac tom tat bai news.
2. Rewrite noi dung theo giong thuong hieu.
3. Luu campaign draft.
4. Dua campaign vao hang doi gui theo tung tep khach hang.

## Chay local

```bash
npm start
```

App mac dinh chay tai `http://localhost:3000`.

## Tinh nang hien co

- Quan ly `brand voice`.
- Tao va luu `audience segments`.
- Rewrite noi dung theo che do offline template.
- Tu dong chuyen sang OpenAI neu co `OPENAI_API_KEY`.
- Tao draft campaign va dua vao hang doi gui.
- Ho tro gui that qua `Postmark` neu da cau hinh API.
- Ho tro webhook `Postmark` de cap nhat `delivered / opened / clicked / bounced`.

## Bien moi truong tuy chon

- `OPENAI_API_KEY`: bat rewrite bang OpenAI.
- `OPENAI_MODEL`: tuy chon model, mac dinh la `gpt-4.1-mini`.
- `POSTMARK_SERVER_TOKEN`: server token cua Postmark.
- `POSTMARK_FROM_EMAIL`: dia chi nguoi gui da duoc xac minh trong Postmark.
- `POSTMARK_REPLY_TO`: dia chi reply-to, tuy chon.
- `POSTMARK_BROADCAST_STREAM`: stream dung cho email marketing, mac dinh `broadcast-outbound`.
- `POSTMARK_TRANSACTIONAL_STREAM`: stream transactional, mac dinh `outbound`.
- `POSTMARK_WEBHOOK_SECRET`: secret tu dat de bao ve webhook endpoint.
- `PORT`: cong chay local.

## Ket noi Postmark cho business

1. Tao hoac chon mot `Server` trong Postmark.
2. Tao mot `Broadcast Message Stream` cho email marketing.
3. Lay `Server Token` trong tab `API Tokens`.
4. Xac minh dia chi gui hoac domain gui trong Postmark.
5. Tao file `.env` tai root project va dien cac bien:

```bash
OPENAI_API_KEY=your_openai_key
POSTMARK_SERVER_TOKEN=your_postmark_server_token
POSTMARK_FROM_EMAIL=marketing@yourdomain.com
POSTMARK_REPLY_TO=reply@yourdomain.com
POSTMARK_BROADCAST_STREAM=broadcast-outbound
POSTMARK_TRANSACTIONAL_STREAM=outbound
POSTMARK_WEBHOOK_SECRET=your_custom_secret
```

6. Chay app:

```bash
npm start
```

7. Trong Postmark, vao `Webhooks` cua stream broadcast va cau hinh webhook URL:

- `POST https://your-domain.com/api/postmark/webhook`

8. Khi tao webhook, nen gui kem custom header:

- `X-Postmark-Webhook-Secret: <POSTMARK_WEBHOOK_SECRET>`

9. Bat cac event webhook toi thieu:

- `Delivery`
- `Open`
- `Click`
- `Bounce`
- `Spam Complaint`
- `Subscription Change`

## Ghi chu van hanh

- Email marketing nen gui qua `Broadcast Message Stream`, khong gui qua stream transactional.
- Luong hien tai se gui moi recipient thanh mot request `/email` de giu don gian cho business nho va trung binh.
- Neu sau nay volume lon, minh khuyen nang cap sang `Postmark /email/batch` hoac `Bulk API`.
- Open tracking va link tracking dang duoc bat tren moi email gui bang API.

## Tai lieu chinh thuc nen doc

- Message Streams: https://postmarkapp.com/support/article/how-to-create-and-send-through-message-streams
- Email API: https://postmarkapp.com/developer/api/email-api
- Webhooks overview: https://postmarkapp.com/developer/webhooks/webhooks-overview

## Deploy production len Vercel

Project da duoc chuan bi san:

- `api/index.mjs`: Vercel Function entrypoint
- `vercel.json`: rewrite `/api/*` ve function va config runtime

### Cach deploy

1. Push code len Git repository.
2. Trong Vercel, tao project moi va connect repository.
3. Trong `Environment Variables`, them:

```bash
OPENAI_API_KEY=your_openai_key
POSTMARK_SERVER_TOKEN=your_postmark_server_token
POSTMARK_FROM_EMAIL=marketing@yourdomain.com
POSTMARK_REPLY_TO=reply@yourdomain.com
POSTMARK_BROADCAST_STREAM=broadcast-outbound
POSTMARK_TRANSACTIONAL_STREAM=outbound
POSTMARK_WEBHOOK_SECRET=your_custom_secret
```

4. Deploy project.
5. Sau khi co domain Vercel, vao Postmark va dat webhook URL:

- `https://your-project.vercel.app/api/postmark/webhook`

### Luu y production

- `Settings` screen trong app co the luu config Postmark de dung noi bo va test nhanh.
- Tren Vercel production, nen uu tien `Environment Variables` thay vi phu thuoc vao file local.
- State hien tai van dang dung `data/state.json`, phu hop cho local va demo noi bo. Neu dung that cho business, buoc tiep theo nen chuyen sang database ben ngoai de du lieu ben vung tren Vercel.
- `data/state.json` da duoc them vao `.gitignore` de tranh commit nham token Postmark hoac du lieu contact noi bo.
