import { createSlice } from '@reduxjs/toolkit'

const slice = createSlice({
  name: 'opportunity',
  initialState: {
    opportunity: undefined,
    opportunities: undefined,
  },
  reducers: {
    opportunityOpportunity(state, action) {
      return {
        ...state,
        opportunity: action.payload,
      }
    },
    opportunityOpportunities(state, action) {
      return {
        ...state,
        opportunities: action.payload,
      }
    },
  }
})

export const {
  opportunityOpportunity,
  opportunityOpportunities,
} = slice.actions

export const opportunity = slice.reducer
