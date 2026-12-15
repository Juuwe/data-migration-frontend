import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit'

import { requestMigrationMethodTextEmbeddings } from '../modules/migrationMethodSearchWorker'
import type { RootState } from '../migrationMethodsStore'

export interface TextEmbedding {
  description: string
  embedding: number[]
}

interface SearchState {
  textEmbeddings: Record<number, TextEmbedding>
  pendingRequests: number
  loading: boolean
  progress: number
  error: string | null
}

const initialState: SearchState = {
  textEmbeddings: {},
  pendingRequests: 0,
  loading: false,
  progress: 0,
  error: null,
}

let textQueue = Promise.resolve()

export const loadTextEmbeddings = createAsyncThunk<
  { methodDescriptions: Array<{ id: number; description: string }>; embeddings: Record<number, number[]> },
  Array<{ id: number; description: string }>,
  { state: RootState; rejectValue: string }
>(
  'search/loadTextEmbeddings',
  async (methodDescriptions, { dispatch, getState, rejectWithValue }) => {
    const request = textQueue.then(async () => {
      const cached = getState().search.textEmbeddings
      const missing = methodDescriptions.filter((methodDescription) => cached[methodDescription.id]?.description !== methodDescription.description)
      if (!missing.length) return { methodDescriptions: missing, embeddings: {} }

      const embeddings = await requestMigrationMethodTextEmbeddings(missing, (progress) => {
        dispatch(setSearchProgress(progress))
      })
      return { methodDescriptions: missing, embeddings }
    })
    // Ожидаем запись результата в Redux перед следующим чтением кэша.
    let releaseQueue!: () => void
    textQueue = new Promise<void>((resolve) => { releaseQueue = resolve })
    try {
      return await request
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : 'Не удалось загрузить модель поиска',
      )
    } finally {
      // fulfilled/rejected обрабатываются после возврата из payloadCreator.
      setTimeout(releaseQueue, 0)
    }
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
        state.pendingRequests += 1
        state.loading = true
        state.progress = 0
        state.error = null
      })
      .addCase(loadTextEmbeddings.fulfilled, (state, action) => {
        state.pendingRequests -= 1
        state.loading = state.pendingRequests > 0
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
        state.pendingRequests -= 1
        state.loading = state.pendingRequests > 0
        state.error = action.payload ?? 'Не удалось загрузить модель поиска'
      })
  },
})

export const { setSearchProgress } = searchSlice.actions
export default searchSlice.reducer
