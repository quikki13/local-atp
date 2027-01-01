"use server";

import { v4 as uuidv4, UUIDTypes } from "uuid";
import postgres from "postgres";

import { revalidatePath } from "next/cache";

import { URLS } from "@/app/consts/common";

import { ITour } from "@/app/tours/types";

import { IGamePostData } from "@/app/add_games/types";

const sql = postgres(process.env.POSTGRES_URL_LAYERO!, { ssl: "require" });

export const createTour = async (data: ITour) => {
  const { season_id, date, name } = data;
  const path = URLS.tours;
  try {
    await sql`
    INSERT INTO tours (id, season_id, date)
    VALUES (${uuidv4()}, ${season_id}, ${date})
  `;
  } catch (err) {
    console.error(err);
  }
  revalidatePath(path);
};

export const removeTour = async (id: string) => {
  const path = URLS.tours;
  await sql`DELETE FROM tours WHERE id = ${id}`;
  revalidatePath(path);
};

export const createSeason = async (data: { year: string }) => {
  const { year } = data;
  const path = URLS.seasons;
  try {
    await sql`
    INSERT INTO seasons (id, year, name)
    VALUES (${uuidv4()}, ${Number(year)}, ${`Season ${year}`})
  `;
  } catch (err) {
    console.error(err);
  }
  revalidatePath(path);
};

export const createPlayer = async (data: {
  name: string;
  email?: string;
}): Promise<{ success: true } | { success: false; error: string }> => {
  const { name, email } = data;
  const path = URLS.players;
  try {
    await sql`
    INSERT INTO players (id, name, email, image_url)
    VALUES (${uuidv4()}, ${name}, ${email || ""}, ${"/players/no-avatar.png"})
  `;
    revalidatePath(path);
    return { success: true };
  } catch (err) {
    console.error(err);
    return { success: false, error: "Failed to add player. Please try again." };
  }
};

export const addGames = async (games: IGamePostData[]) => {
  const path = URLS.add_games;
  try {
    await sql`insert into games ${sql(games)}
  `.values();
  } catch (err) {
    console.error(err);
  }
};

export const updateSeasonTable = async (data: (string | number)[][]) => {
  try {
    await sql`
      insert into seasons_table (season_id, player_id, score)
      select uuid(season_id), uuid(player_id), cast(score AS INTEGER)
      from (values ${sql(data)}) as new_season_table_item (season_id, player_id, score)
      on conflict (season_id, player_id) do update
      set score = excluded.score + seasons_table.score
      returning *
    `.describe();
  } catch (err) {
    console.error(err);
  }
};

export const createUniqueSeason = async () => {
  try {
    await sql`
        create unique index idx_season_player_unique
        on seasons_table (season_id, player_id);
    `;
  } catch (err) {
    console.error(err);
  }
};

export const createUniqueTour = async () => {
  try {
    await sql`
        create unique index idx_season_tour_player_unique
        on tours_table (tour_id, season_id, player_id);
    `;
  } catch (err) {
    console.error(err);
  }
};

export const updateTourTable = async (data: (string | number)[][]) => {
  try {
    await sql`
      insert into tours_table (tour_id, season_id, player_id, score)
      select uuid(tour_id), uuid(season_id), uuid(player_id), cast(score AS INTEGER)
      from (values ${sql(data)}) as new_tour_table_item (tour_id, season_id, player_id, score)
      on conflict (tour_id, season_id, player_id) do update
      set score = excluded.score + tours_table.score
      returning *
    `.describe();
  } catch (err) {
    console.error(err);
  }
};

export const postFormGames = async (
  games: IGamePostData[],
  seasonsData: (string | number)[][],
  toursData: (string | number)[][],
) => {
//   const uniqueSeasons = createUniqueSeason();
// const uniqueTours = createUniqueTour();

  const promise1 = addGames(games);
  const promise2 = updateSeasonTable(seasonsData);
  const promise3 = updateTourTable(toursData);

  Promise.all([ promise1, promise2, promise3]).then((values) => {
    console.log(values);
  });
};

// const UpdateInvoice = FormSchema.omit({ id: true, date: true });

// export async function updateInvoice(id: string, formData: FormData) {
//   const { customerId, amount, status } = UpdateInvoice.parse({
//     customerId: formData.get("customerId"),
//     amount: formData.get("amount"),
//     status: formData.get("status"),
//   });

//   const amountInCents = amount * 100;

//   try {
//     await sql`
//     UPDATE invoices
//     SET customer_id = ${customerId}, amount = ${amountInCents}, status = ${status}
//     WHERE id = ${id}
//   `;
//   } catch (err) {
//     console.log(err);
//   }
//     revalidatePath("/dashboard/invoices");
//     redirect("/dashboard/invoices");
// }

// export async function deleteInvoice(id: string) {
//   throw new Error('Failed to Delete Invoice');
//     await sql`DELETE FROM invoices WHERE id = ${id}`;
//     revalidatePath("/dashboard/invoices");

// }

interface IndexedObject {
  [key: string | number]: number | string;
}
