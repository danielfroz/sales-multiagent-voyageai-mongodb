import { createSlice } from '@reduxjs/toolkit'

const slice = createSlice({
  name: 'customer',
  initialState: {
    customer: undefined,
    customers: undefined,
  },
  reducers: {
    customerCustomer(state, action) {
      return {
        ...state,
        customer: action.payload
      }
    },
    customerCustomers(state, action) {
      return {
        ...state,
        customers: action.payload,
      }
    },
    customerClear(state, action) {
      return {
        ...state,
        customer: undefined
      }
    }
  }
})

export const {
  customerCustomer,
  customerCustomers,
  customerClear,
} = slice.actions

export const customer = slice.reducer
