# TryOn - Virtual Jewelry Try-On App (Archived)

**Status:** Sunset / Archived (December 2024)

A virtual try-on application that allowed users to preview jewelry items on their photos using Google's Gemini AI for image generation.

## What This Was

TryOn was an experimental app built to explore AI-powered virtual try-on technology:

- **Virtual Try-On:** Users could upload a photo and select jewelry items from a catalog to see AI-generated previews of how the jewelry would look on them
- **Style Transfer:** Optional "style studio" mode for applying artistic styles to photos
- **Video Generation:** Experimental feature using Google Veo to generate short videos

## Tech Stack

- **Backend:** Node.js + Express
- **Frontend:** React + Vite + Tailwind CSS
- **AI:** Google Gemini 2.5 Flash (image generation), Google Veo 3 (video generation)
- **Database:** SQLite (for catalog management)

## Architecture

```
/apps/tryon/
├── backend/           # Express API server
│   ├── server.js      # Main server (API routes, file uploads)
│   ├── src/
│   │   ├── gemini.js  # Gemini API integration for image gen
│   │   ├── veo.js     # Veo API integration for video gen
│   │   ├── db.js      # SQLite database setup
│   │   └── logger.js  # JSON logging
│   └── .env.example   # Environment template
└── frontend/          # React SPA
    ├── src/
    │   └── App.jsx    # Main app component
    └── dist/          # Production build
```

## Why It Was Sunset

This project was an experiment in AI-powered virtual try-on technology. While functional, it wasn't pursued further as a product. The codebase is preserved here for reference.

## Running Locally (For Reference)

1. Clone and install dependencies:
   ```bash
   cd backend && npm install
   cd ../frontend && npm install
   ```

2. Set up environment:
   ```bash
   cp backend/.env.example backend/.env
   # Add your GEMINI_API_KEY
   ```

3. Build frontend and run:
   ```bash
   cd frontend && npm run build
   cd ../backend && npm start
   ```

## License

This code is provided as-is for reference purposes.

---

*Archived December 2024*
