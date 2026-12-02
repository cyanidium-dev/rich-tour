// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { afterEach, expect, it } from "vitest";

import Input from "./Input";

afterEach(cleanup);

function Form({ values, children }: { values: Record<string, unknown>; children: ReactNode }) {
  const methods = useForm({ defaultValues: values });
  return <FormProvider {...methods}>{children}</FormProvider>;
}

it.each([
  ["+38 (050) 123-45-67", "+38 (050) 123-45-67"],
  [undefined, ""],
  [null, ""],
  [123, ""],
])("passes a masked field value %j to the input as %j", (value, shown) => {
  render(
    <Form values={{ phone: value }}>
      <Input fieldName="phone" placeholder="Телефон" mask="phone" />
    </Form>,
  );
  expect(screen.getByLabelText<HTMLInputElement>("Телефон").value).toBe(shown);
});
