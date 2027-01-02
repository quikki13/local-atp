import postgres from "postgres";

// Гард строки подключения
export const createSql = () => {
  const connectionString = process.env.POSTGRES_URL_LAYERO;

  if (!connectionString) {
    throw new Error(
      "POSTGRES_URL_LAYERO is not set. Add it to .env locally or to the hosting dashboard (Layero) environment variables, then restart the server.",
    );
  }

  return postgres(connectionString, { ssl: "require" });
};
