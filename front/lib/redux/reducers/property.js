import { createSlice } from '@reduxjs/toolkit'

const slice = createSlice({
  name: 'property',
  initialState: {
    property: undefined,
    properties: undefined,
  },
  reducers: {
    propertyProperty(state, action) {
      return {
        ...state,
        property: action.payload
      }
    },
    propertyProperties(state, action) {
      return {
        ...state,
        properties: action.payload,
      }
    },
  }
})

export const {
  propertyProperty,
  propertyProperties,
} = slice.actions

export const property = slice.reducer
