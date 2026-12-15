import { configureStore } from '@reduxjs/toolkit'

import draftReducer from './slices/migrationMethodDraftSlice'
import methodsReducer from './slices/migrationMethodsSlice'
import searchReducer from './slices/migrationMethodSearchSlice'
import userReducer from './slices/migrationMethodsUserSlice'

export const store = configureStore({
  reducer: {
    methods: methodsReducer,
    draft: draftReducer,
    user: userReducer,
    search: searchReducer,
  },
  // Redux DevTools подключается автоматически в development-сборке.
})

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch
