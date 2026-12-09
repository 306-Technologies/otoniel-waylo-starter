export const getBaseURL = () => {
  return import.meta.env.NEXT_PUBLIC_BASE_URL || "https://localhost:8000"
}
