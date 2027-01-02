import { Table } from "@radix-ui/themes";

import { tableBody, skeletonBody, tableHead } from "./helpers";
import { getPlayers } from "./api";
import { DialogContent } from "./dialog";

// рендер на каждый запрос: данные из БД не должны запекаться в статику на билде
export const dynamic = "force-dynamic";

export default async function Page() {
  const { players } = await getPlayers();

  return (
    <main className='flex min-h-screen flex-col'>
      <div className='flex flex-col gap-y-2 items-start shrink-0 mt-4'>
        <DialogContent />

        <Table.Root variant='surface' className='w-full'>
          {tableHead(!players.length)}
          <Table.Body>{!players.length ? skeletonBody() : tableBody(players)}</Table.Body>
        </Table.Root>
      </div>
    </main>
  );
}