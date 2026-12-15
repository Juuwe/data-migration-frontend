import axios from 'axios'

export const getMigrationMethodsHttpStatus = (error: unknown): number | undefined =>
  axios.isAxiosError(error) ? error.response?.status : undefined

// Прокси Vite возвращает 5xx, если бэкенд не запущен.
export const isMigrationMethodsBackendUnavailable = (error: unknown): boolean => {
  const status = getMigrationMethodsHttpStatus(error)
  return status === undefined || status >= 500
}

export const getMigrationMethodsRequestErrorMessage = (error: unknown, fallback: string): string => {
  const status = getMigrationMethodsHttpStatus(error)

  switch (status) {
    case 400:
      return 'Некорректные данные запроса'
    case 401:
      return 'Требуется авторизация'
    case 403:
      return 'Недостаточно прав'
    case 404:
      return 'Метод миграции не найден'
    case 409:
      return 'Такая запись уже существует'
    case 413:
      return 'Файл слишком большой'
    default:
      return status && status < 500 ? fallback : 'Сервис недоступен, попробуйте позже'
  }
}
