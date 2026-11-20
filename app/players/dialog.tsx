"use client";

import { useState } from "react";
import { Dialog, Flex, Button } from "@radix-ui/themes";
import { PlusCircledIcon } from "@radix-ui/react-icons";

import { Formik, Form, Field, ErrorMessage } from "formik";

import { createPlayer } from "@/app/api/actions";
import { Loader } from "@/components/Loader";

export const DialogContent = () => {
  const [open, setOpen] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const getErrorMessage = (name: string) => {
    return (
      <ErrorMessage name={name}>
        {(msg) => <div className="text-red-400 text-[14px]">{msg}</div>}
      </ErrorMessage>
    );
  };

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(isOpen) => {
        setOpen(isOpen);
        if (isOpen) setSubmitError(null);
      }}
    >
      <Dialog.Trigger>
        <Button variant='surface' className='cursor-pointer'>
          <PlusCircledIcon /> Add new Player
        </Button>
      </Dialog.Trigger>

      <Dialog.Content maxWidth="450px">
        <Dialog.Title>Adding new Player</Dialog.Title>
        <Dialog.Description size="2" mb="4">
          Paste the name of new player in format FirstName SecondName. Email is
          optional field
        </Dialog.Description>

        <Formik
          initialValues={{ name: "", email: "" }}
          validate={(values) => {
            const playerNameregex = /^[A-Z][a-z]*\s[A-Z][a-z]*$/;
            const errors: { name?: string; email?: string } = {};
            if (!values.name) {
              errors.name = "Player name is required";
            } else if (!playerNameregex.test(values.name)) {
              errors.name =
                "Please use next pattern for name: FirstName SecondName (start its from capitals)";
            }
            if (
              values.email &&
              !/^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i.test(values.email)
            ) {
              errors.email = "Invalid email address";
            }
            return errors;
          }}
          onSubmit={async (values, { setSubmitting, resetForm }) => {
            const result = await createPlayer(values);
            setSubmitting(false);

            if (result.success) {
              resetForm();
              setOpen(false);
            } else {
              setSubmitError(result.error);
            }
          }}
        >
          {({ isSubmitting }) => (
            <Form>
              <Flex direction="column" gap="3">
                <Field
                  type="name"
                  name="name"
                  placeholder="Player name"
                  disabled={isSubmitting}
                />
                {getErrorMessage("name")}
                <Field
                  type="email"
                  name="email"
                  placeholder="Email"
                  disabled={isSubmitting}
                />
                {getErrorMessage("email")}
                {submitError && (
                  <div className="text-red-400 text-[14px]">{submitError}</div>
                )}
                {isSubmitting && <Loader />}
              </Flex>
              <Flex gap="3" mt="4" justify="end">
                <Dialog.Close>
                  <Button variant="soft" color="gray" disabled={isSubmitting}>
                    Cancel
                  </Button>
                </Dialog.Close>

                <Button type="submit" disabled={isSubmitting}>
                  Submit
                </Button>
              </Flex>
            </Form>
          )}
        </Formik>
      </Dialog.Content>
    </Dialog.Root>
  );
};
