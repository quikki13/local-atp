"use client";

import { useState, useEffect } from "react";
import {
  Flex,
  Text,
  Button,
  Select as RadixSelect,
  TextField,
  Callout,
} from "@radix-ui/themes";
import { motion } from "motion/react";

import {
  Formik,
  Form,
  Field,
  FieldArray,
  ErrorMessage,
  FieldProps,
} from "formik";

import { v4 as uuidv4 } from "uuid";

import { Select } from "@/components/Select";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { URLS } from "@/consts/common";
import { getData } from "@/utils/common";

import {
  onValidateForm,
  onSubmit,
  onValidateScore,
  comparePoints,
} from "./helpers";

import { IResponseData, IResponseData as IInputsData, IGameFormValues } from "./types";

export default function Page() {
  const limitGames = 10;

  const getInitData = (id: string): IGameFormValues => {
    return {
      id: id,
      season_id: "",
      tour_id: "",
      time: "",
      player1: "",
      player2: "",
      player1_score: "",
      player2_score: "",
      winner: "",
      winner_points: "",
    };
  };

  const [data, setData] = useState<IInputsData>({
    players: [],
    seasons: [],
    tours: {},
  });
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getData<IResponseData>(
      `${URLS.add_games}${URLS.api}${URLS.get_data}`,
      setData,
      setError,
    );
  }, []);

  const getErrorMessage = (name: string) => {
    return (
      <ErrorMessage name={name}>
        {(msg) => <div className="text-red-400 text-[14px]">{msg}</div>}
      </ErrorMessage>
    );
  };

  return (
    <ErrorBoundary>
    <main className="flex min-h-screen flex-col">
      {error && (
        <Callout.Root color="ruby" className="mt-2">
          <Callout.Text>Ошибка загрузки: {error}</Callout.Text>
        </Callout.Root>
      )}
      <div className="bg-green-100 w-full rounded-lg p-2 mt-2">
        На данной страничке добавляем матчи сыгранные за игровой день
      </div>

      <div className="max-w-xl">
        <Formik
          initialValues={{ games: [getInitData(uuidv4())] }}
          validate={onValidateForm}
          onSubmit={(values, { setSubmitting }) => {
            onSubmit(values);
            setSubmitting(false);
          }}
        >
          {({ values, errors, isSubmitting }) => (
            <Form>
              <FieldArray name="games">
                {({ insert, remove, push }) => (
                  <div>
                    {values.games.map((game, index) => {
                      return (
                        <motion.div
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          key={game.id}
                          exit={{ opacity: 0 }}
                        >
                          <Flex
                            direction="column"
                            key={game.id}
                            gap="3"
                            className="border-2 border-sky-500 rounded-lg mt-6 p-2"
                          >
                            <Text className="font-semibold">{`Game ${index + 1}`}</Text>

                            {/* season */}
                            <div className="flex flex-row items-center gap-1.5 w-1/2">
                              <span className="text-gray-800">Season: </span>
                              <Field
                                name={`games[${index}].season_id`}
                                type="select"
                              >
                                {/* @ts-ignore */}
                                {({ field, form, meta }) => (
                                  <Select
                                    label="Season"
                                    value={field.value}
                                    onValueChange={(e) => {
                                      form.setFieldValue(field.name, e);
                                    }}
                                    {...field}
                                    placeholder="Select a season"
                                  >
                                    {data.seasons.map((season) => (
                                      <RadixSelect.Item
                                        key={season.id}
                                        value={season.id}
                                      >
                                        {season.name}
                                      </RadixSelect.Item>
                                    ))}
                                  </Select>
                                )}
                              </Field>
                              {getErrorMessage(`games[${index}].season_id`)}
                            </div>

                            {/* tour */}
                            <div className="flex flex-row items-center gap-1.5 w-1/2">
                              <span className="text-gray-800">Tour: </span>
                              <Field
                                name={`games[${index}].tour_id`}
                                label="tour"
                                className="min-w-[100px]"
                              >
                                {/* @ts-ignore */}
                                {({ field, form, meta }) => (
                                  <Select
                                    label="Tour"
                                    value={field.value}
                                    onValueChange={(e) => {
                                      form.setFieldValue(field.name, e);
                                    }}
                                    {...field}
                                    placeholder="Select a season"
                                  >
                                    {game.season_id &&
                                      data.tours[game.season_id].map((tour) => (
                                        <RadixSelect.Item
                                          key={tour.id}
                                          value={tour.id}
                                        >
                                          {tour.name}
                                        </RadixSelect.Item>
                                      ))}
                                  </Select>
                                )}
                              </Field>
                              {getErrorMessage(`games[${index}].tour_id`)}
                            </div>

                            {/* player 1 */}
                            <div
                              className="flex flex-row 
              items-center gap-1.5 max-sm:grid max-sm:grid-cols-6 max-sm:items-center 
              max-sm:p-1 max-sm:border max-sm:border-orange-300 
              max-sm:rounded-lg"
                            >
                              <span className="text-gray-800 max-sm:col-span-1 max-sm:col-start-1">
                                Player 1:{" "}
                              </span>

                              <div className="max-sm:col-span-2 max-sm:col-start-2">
                                <Field
                                  className="min-w-[100px]"
                                  name={`games[${index}].player1`}
                                >
                                  {({ field, form, meta }: FieldProps) => (
                                    <Select
                                      label="Player1"
                                      onValueChange={(e) => {
                                        form.setFieldValue(field.name, e);
                                      }}
                                      {...field}
                                      value={field.value}
                                      placeholder="select a player 1"
                                    >
                                      {data.players.map((player) => (
                                        <RadixSelect.Item
                                          key={player.id}
                                          value={player.id.toString()}
                                          disabled={
                                            form.values.games.length &&
                                            form.values.games[index] &&
                                            form.values.games[index].player2 ===
                                              player.id
                                          }
                                        >
                                          {player.name}
                                        </RadixSelect.Item>
                                      ))}
                                    </Select>
                                  )}
                                </Field>
                                {getErrorMessage(`games[${index}].player1`)}
                              </div>

                              <span className="text-cyan-600 sm:ml-2.5 max-sm:col-span-1 max-sm:col-start-1">
                                Points:{" "}
                              </span>
                              <Field
                                className="min-w-[100px]"
                                name={`games[${index}].player1_score`}
                                validate={onValidateScore}
                              >
                                {({ field, form, meta }: FieldProps) => (
                                  <TextField.Root
                                    name="player1-points"
                                    className="max-sm:col-span-2 max-sm:col-start-2"
                                    color={comparePoints(
                                      game.player1_score,
                                      game.player2_score,
                                    )}
                                    variant="soft"
                                    placeholder="paste points"
                                    onChange={(e) => {
                                      form.setFieldValue(
                                        field.name,
                                        e.target.value,
                                      );
                                    }}
                                    value={game.player1_score}
                                  />
                                )}
                              </Field>
                              {errors?.games?.length &&
                                // @ts-ignore
                                errors?.games[index]?.player1_score && (
                                  <div className="text-red-300">
                                    {/* @ts-ignore */}
                                    {errors?.games[index].player1_score}
                                  </div>
                                )}
                            </div>

                            {/* player 2 */}
                            <div
                              className="flex flex-row 
              items-center gap-1.5 max-sm:grid max-sm:grid-cols-6 max-sm:items-center 
              max-sm:p-1 max-sm:border max-sm:border-orange-300 
              max-sm:rounded-lg"
                            >
                              <span className="text-gray-800 max-sm:col-span-1 max-sm:col-start-1">
                                Player 2:{" "}
                              </span>
                              <div className="max-sm:col-span-2 max-sm:col-start-2">
                                <Field
                                  className="min-w-[100px]"
                                  name={`games[${index}].player2`}
                                >
                                  {({ field, form, meta }: FieldProps) => (
                                    <Select
                                      label="Player2"
                                      onValueChange={(e) => {
                                        form.setFieldValue(field.name, e);
                                      }}
                                      {...field}
                                      value={field.value}
                                      placeholder="select a player 2"
                                    >
                                      {data.players.map((player) => (
                                        <RadixSelect.Item
                                          key={player.id}
                                          value={player.id.toString()}
                                          disabled={
                                            form.values.games.length &&
                                            form.values.games[index] &&
                                            form.values.games[index].player1 ===
                                              player.id
                                          }
                                        >
                                          {player.name}
                                        </RadixSelect.Item>
                                      ))}
                                    </Select>
                                  )}
                                </Field>
                                {getErrorMessage(`games[${index}].player2`)}
                              </div>

                              <span className="text-cyan-600 sm:ml-2.5 max-sm:col-span-1 max-sm:col-start-1">
                                Points:{" "}
                              </span>
                              <Field
                                className="min-w-[100px]"
                                name={`games[${index}].player2_score`}
                                validate={onValidateScore}
                              >
                                {({ field, form, meta }: FieldProps) => (
                                  <TextField.Root
                                    name="player2-points"
                                    className="max-sm:col-span-2 max-sm:col-start-2"
                                    color={comparePoints(
                                      game.player1_score,
                                      game.player2_score,
                                    )}
                                    variant="soft"
                                    placeholder="paste points"
                                    onChange={(e) => {
                                      form.setFieldValue(
                                        field.name,
                                        e.target.value,
                                      );
                                    }}
                                    value={game.player2_score}
                                  />
                                )}
                              </Field>
                              {errors?.games?.length &&
                                // @ts-ignore
                                errors?.games[index]?.player2_score && (
                                  <div className="text-red-300">
                                    {/* @ts-ignore */}
                                    {errors?.games[index]?.player2_score}
                                  </div>
                                )}
                            </div>

                            <div className="flex justify-end">
                              <Button
                                color="ruby"
                                disabled={values.games.length === 1}
                                onClick={() => remove(index)}
                              >
                                Remove
                              </Button>
                            </div>
                          </Flex>
                        </motion.div>
                      );
                    })}

                    {
                      <Flex direction="column" gap="2" className="mt-4">
                        {limitGames > values.games.length && (
                          <Button onClick={() => push(getInitData(uuidv4()))}>
                            Add game
                          </Button>
                        )}
                        <Button
                          color="green"
                          type="submit"
                          disabled={isSubmitting}
                        >
                          Save
                        </Button>
                      </Flex>
                    }
                  </div>
                )}
              </FieldArray>
            </Form>
          )}
        </Formik>
      </div>
    </main>
    </ErrorBoundary>
  );
}
