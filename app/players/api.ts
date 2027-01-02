import { createSql } from "@/app/lib/db";

import { IPlayer } from "./types";

const sql = createSql();

export const getPlayers = async () => {
  let data: IPlayer[] = [];
  try {
    data = await sql`SELECT * FROM players;`;
  } catch (err) {
    console.error(err);
  }

  return { players: data };
};
