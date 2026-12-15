import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit'

import { requestMigrationMethodTextEmbeddings } from '../modules/migrationMethodSearchWorker'
import type { RootState } from '../migrationMethodsStore'

export interface TextEmbedding {
  description: string
  embedding: number[]
}

interface SearchState {
  // Кэш текстовых эмбеддингов: считается один раз и хранится в Redux.
  textEmbeddings: Record<number, TextEmbedding>
  loading: boolean
  progress: number
  error: string | null
}

const initialState: SearchState = {
  textEmbeddings: {},
  loading: false,
  progress: 0,
  error: null,
}

export const loadTextEmbeddings = createAsyncThunk<
  { methodDescriptions: Array<{ id: number; description: string }>; embeddings: Record<number, number[]> },
  Array<{ id: number; description: string }>,
  { state: RootState; rejectValue: string }
>(
  'search/loadTextEmbeddings',
  async (methodDescriptions, { dispatch, rejectWithValue }) => {
    try {
      const embeddings = await requestMigrationMethodTextEmbeddings(methodDescriptions, (progress) => {
        dispatch(setSearchProgress(progress))
      })
      return { methodDescriptions, embeddings }
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : 'Не удалось загрузить модель поиска',
      )
    }
  },
  {
    // Если тексты уже в Redux, повторно их не эмбеддим.
    condition: (methodDescriptions, { getState }) => {
      const cached = getState().search.textEmbeddings
      return methodDescriptions.some((methodDescription) => cached[methodDescription.id]?.description !== methodDescription.description)
    },
  },
)

const searchSlice = createSlice({
  name: 'search',
  initialState,
  reducers: {
    setSearchProgress(state, action: PayloadAction<number>) {
      state.progress = Math.max(0, Math.min(100, action.payload))
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loadTextEmbeddings.pending, (state) => {
        state.loading = true
        state.progress = 0
        state.error = null
      })
      .addCase(loadTextEmbeddings.fulfilled, (state, action) => {
        state.loading = false
        state.progress = 100

        action.payload.methodDescriptions.forEach((methodDescription) => {
          const embedding = action.payload.embeddings[methodDescription.id]
          if (!embedding) return
          state.textEmbeddings[methodDescription.id] = {
            description: methodDescription.description,
            embedding,
          }
        })
      })
      .addCase(loadTextEmbeddings.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload ?? 'Не удалось загрузить модель поиска'
      })
  },
})

export const { setSearchProgress } = searchSlice.actions
export default searchSlice.reducer
