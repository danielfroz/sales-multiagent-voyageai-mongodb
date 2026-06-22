import { createSlice } from '@reduxjs/toolkit'

const slice = createSlice({
  name: 'chat',
  initialState: {
    session: undefined,
    messages: [],
    loading: false,
  },
  reducers: {
    chatSession(state, action) {
      return {
        ...state,
        session: action.payload
      }
    },
    chatLoading(state, action) {
      state.loading = action.payload
    },
    chatAddMessage(state, action) {
      state.messages.push(action.payload)
    },
    chatClear(state) {
      state.session = undefined
      state.messages = []
      state.loading = false
    },
  }
})

export const {
  chatSession,
  chatLoading,
  chatAddMessage,
  chatClear,
} = slice.actions

export const chat = slice.reducer
