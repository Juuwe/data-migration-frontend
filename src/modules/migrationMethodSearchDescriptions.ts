const FALLBACK = 'Data migration method for enterprise information systems.'

export const getMigrationMethodEnglishDescription = (descriptionEn?: string | null): string => {
  const value = descriptionEn?.trim()
  return value ? value : FALLBACK
}
