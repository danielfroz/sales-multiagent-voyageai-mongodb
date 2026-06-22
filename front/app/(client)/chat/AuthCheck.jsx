'use client'

import { useRouter } from "next/navigation"
import { useEffect } from "react"
import { useSelector } from "react-redux"

const AuthCheck = ({ children }) => {
  const customer = useSelector(state => state.customer.customer)
  const router = useRouter()

  useEffect(() => {
    if(!customer) {
      router.push('/customer')
      return
    }
  }, [ customer ])

  if(!customer || !customer.id || !customer.mobile)
    return null

  return children
}

export default AuthCheck