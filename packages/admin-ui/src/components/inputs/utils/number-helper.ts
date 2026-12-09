export const getNumberOfDecimalPlaces = (value: number) => {
  if (!Number.isFinite(value)) {
    return 0;
  }

  const stringValue = value.toString();

  if (stringValue.includes("e-")) {
    const [, exponent = "0"] = stringValue.split("e-");
    return Number(exponent);
  }

  const decimals = stringValue.split(".")[1];

  return decimals ? decimals.length : 0;
};
