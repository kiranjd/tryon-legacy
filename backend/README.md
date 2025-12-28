Tryon Backend (Express)

- API base: `/api` (or `${BASE_PATH}/api` if `BASE_PATH` is set)
- Serves frontend if `../frontend/dist` exists (mounted at `BASE_PATH`)

Env
- `PORT` (default 3080)
- `BASE_PATH` (optional, e.g., `/tryon` when reverse-proxying)
- `GEMINI_API_KEY` (required)
- `MODEL_ID` (default `gemini-2.5-flash-image-preview`)
- `VIDEO_MODEL_ID` (default `veo-3.0-fast-generate-preview` for Veo video gen)
- `DATA_DIR`, `UPLOAD_DIR` (default local `data/` and `uploads/`)

Run
- Dev: `pnpm --filter @tryon/backend dev`
- Prod: `pnpm --filter @tryon/backend start`

Endpoints
- `GET ${BASE_PATH}/api/health`
- `GET ${BASE_PATH}/api/catalog`
- `POST ${BASE_PATH}/api/catalog/upload` (multipart `item_file`, `name`, `desc`)
- `POST ${BASE_PATH}/api/tryon` (multipart `photo` or JSON with `image_base64`, `mime_type`; fields: `selections[]`, `prompt`)
  - Response: `{ imageDataUrl, jobId, snapshot }` (extra fields are optional and safe to ignore)

Seeding a Minimal Catalog
- On startup, if the catalog is empty and the folder in `SEED_CATALOG_DIR` (or `./uploads-seed`) exists, images inside are inserted as simple catalog items. This helps MVP demos avoid an empty catalog. Remove or change the folder to control seeding.
