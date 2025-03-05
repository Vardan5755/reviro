import dotenv from "dotenv";

dotenv.config();

export const Credentials = {
    LOG_LEVEL: process.env.LOG_LEVEL ?? "info",
    LOG_STORAGE: process.env.LOG_STORAGE ?? ".logs",
    BASE_URL: process.env.BASE_URL,
    ADMIN_EMAIL: process.env.ADMIN_EMAIL,
    ADMIN_PASSWORD: process.env.ADMIN_PASSWORD,
    VERIFICATION_TOKEN: process.env.VERIFICATION_TOKEN,
    INVALID_ACCESS_TOKEN: process.env.INVALID_ACCESS_TOKEN,
    DELAY: process.env.DELAY,
    LONG_STR: process.env.LONG_STR,
    SUPER_USER_EMAIL: process.env.SUPER_USER_EMAIL,
    SUPER_USER_PASS: process.env.SUPER_USER_PASS
};

export const CommonValues = {
    STRIPE_ACCOUNT: [
        "reviro",
        "social_wave"
    ],
    SOURCE: [
        "reviro",
        "google"
    ]
};
