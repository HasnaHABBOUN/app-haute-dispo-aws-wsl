// En production : "/api" (meme domaine CloudFront, pas de CORS)
// En local : defini dans frontend/.env.development
export const API_URL = process.env.REACT_APP_API_URL || "/api";