import { Prompt } from "@medusajs/ui";
import { type PropsWithChildren } from "react";
import { type FieldValues, type UseFormReturn } from "react-hook-form";
import { useBlocker } from "react-router-dom";

import { Form } from "../../common/form";

type RouteModalFormProps<TFieldValues extends FieldValues> = PropsWithChildren<{
  form: UseFormReturn<TFieldValues>;
  blockSearchParams?: boolean;
  onClose?: (isSubmitSuccessful: boolean) => void;
}>;

export const RouteModalForm = <TFieldValues extends FieldValues = FieldValues>({
  form,
  blockSearchParams: blockSearch = false,
  children,
  onClose,
}: RouteModalFormProps<TFieldValues>) => {
  const {
    formState: { isDirty },
  } = form;

  const blocker = useBlocker(({ currentLocation, nextLocation }) => {
    const { isSubmitSuccessful: nextIsSuccessful } = nextLocation.state || {};
    const { isSubmitSuccessful: currentIsSuccessful } =
      currentLocation.state || {};
    const isSubmitSuccessful = nextIsSuccessful || currentIsSuccessful;

    if (isSubmitSuccessful) {
      onClose?.(true);
      return false;
    }

    const isPathChanged = currentLocation.pathname !== nextLocation.pathname;
    const isSearchChanged = currentLocation.search !== nextLocation.search;

    if (blockSearch) {
      const shouldBlock = isDirty && (isPathChanged || isSearchChanged);

      if (isPathChanged) {
        onClose?.(isSubmitSuccessful);
      }

      return shouldBlock;
    }

    const shouldBlock = isDirty && isPathChanged;

    if (isPathChanged) {
      onClose?.(isSubmitSuccessful);
    }

    return shouldBlock;
  });

  const handleCancel = () => {
    blocker?.reset?.();
  };

  const handleContinue = () => {
    blocker?.proceed?.();
    onClose?.(false);
  };

  return (
    <Form form={form}>
      {children}
      <Prompt open={blocker.state === "blocked"} variant="confirmation">
        <Prompt.Content>
          <Prompt.Header>
            <Prompt.Title>Unsaved changes</Prompt.Title>
            <Prompt.Description>
              You have unsaved changes. Do you want to continue without saving?
            </Prompt.Description>
          </Prompt.Header>
          <Prompt.Footer>
            <Prompt.Cancel onClick={handleCancel} type="button">
              Cancel
            </Prompt.Cancel>
            <Prompt.Action onClick={handleContinue} type="button">
              Continue
            </Prompt.Action>
          </Prompt.Footer>
        </Prompt.Content>
      </Prompt>
    </Form>
  );
};
