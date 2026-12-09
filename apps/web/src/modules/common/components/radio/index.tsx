const Radio = ({
  checked,
  "data-testid": dataTestId,
  disabled,
}: {
  checked: boolean
  "data-testid"?: string
  disabled?: boolean
}) => {
  return (
    <>
      <button
        type="button"
        role="radio"
        aria-checked="true"
        data-state={checked ? "checked" : "unchecked"}
        className="group relative flex h-5 w-5 items-center justify-center outline-none"
        data-testid={dataTestId || "radio-button"}
        disabled={disabled}
      >
        <div className="shadow-outline group-hover:shadow-outline bg-card group-data-[state=checked]:bg-primary group-data-[state=checked]:shadow-ring group-focus:!shadow-ring-focus group-disabled:!bg-muted group-disabled:!shadow-outline flex h-[14px] w-[14px] items-center justify-center rounded-full transition-all">
          {checked && (
            <span
              data-state={checked ? "checked" : "unchecked"}
              className="group flex items-center justify-center"
            >
              <div className="bg-card  group-disabled:bg-muted-foreground/60 rounded-full group-disabled:shadow-none h-1.5 w-1.5"></div>
            </span>
          )}
        </div>
      </button>
    </>
  )
}

export default Radio
