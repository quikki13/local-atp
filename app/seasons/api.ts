import { createSql } from "@/app/lib/db";

import { ISeason } from "./types";

const sql = createSql();

export const getSeasons = async () => {
  let data: ISeason[] = [];
  try {
    data = await sql`SELECT * FROM seasons;`;
  } catch (err) {
    console.error(err);
  }

  return { seasons: data };
};
