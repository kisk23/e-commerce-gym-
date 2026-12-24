const { MetadataStorage } = require("@medusajs/framework/mikro-orm/core")

MetadataStorage.clear()

if ((process.env.TEST_TYPE || "").startsWith("integration")) {
  // The test runner creates throwaway databases from these DB_* values.
  if (process.env.DATABASE_URL) {
    const url = new URL(process.env.DATABASE_URL)

    if (!["localhost", "127.0.0.1", "::1"].includes(url.hostname)) {
      throw new Error("Integration tests only run against a local database")
    }

    process.env.DB_HOST = url.hostname
    process.env.DB_PORT = url.port || "5432"
    process.env.DB_USERNAME = decodeURIComponent(url.username)
    process.env.DB_PASSWORD = decodeURIComponent(url.password)
  }

  // Never reach real external services from tests. These are placeholders.
  Object.assign(process.env, {
    REDIS_URL: "",
    RESEND_API_KEY: "re_test_placeholder",
    RESEND_BASE_URL: "http://127.0.0.1:9",
    RESEND_FROM_EMAIL: "test@example.com",
    ORDER_EMAIL_TEST_RECIPIENT: "test@example.com",
    ORDER_ADMIN_EMAILS: "test@example.com",
    STRIPE_API_KEY: "sk_test_placeholder",
    STRIPE_WEBHOOK_SECRET: "whsec_placeholder",
    S3_FILE_URL: "http://127.0.0.1:9/test",
    S3_ENDPOINT: "http://127.0.0.1:9",
    S3_BUCKET: "test",
    S3_REGION: "us-east-1",
    S3_ACCESS_KEY_ID: "test",
    S3_SECRET_ACCESS_KEY: "test",
  })
}
