import { type PropsWithChildren } from "react";
import {
  FormProvider,
  type FieldValues,
  type UseFormReturn,
} from "react-hook-form";

type FormProps<TFieldValues extends FieldValues> = PropsWithChildren<{
  form: UseFormReturn<TFieldValues>;
}>;

export const Form = <TFieldValues extends FieldValues = FieldValues>({
  form,
  children,
}: FormProps<TFieldValues>) => {
  return <FormProvider {...form}>{children}</FormProvider>;
};
