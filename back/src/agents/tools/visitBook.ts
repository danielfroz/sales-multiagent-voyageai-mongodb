import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { container } from "@danielfroz/sloth";
import { Types } from "@/types.ts";
import { v7 } from "@std/uuid";

export const visitBook = tool(
  async ({ propertyId, propertyName, propertyAddress, date, time, customerId, customerName, customerMobile }) => {
    const log = container.resolve(Types.Log)
    const rvisit = container.resolve(Types.Repos.Visit)

    log.info({ msg: 'booking visit', propertyId, date, time, customerName })

    // Check if slot is already booked
    const existing = await rvisit.list({ propertyId })
    const conflict = existing.find(v => v.date === date && v.time === time)

    if(conflict) {
      return `The slot at ${time} on ${date} is already booked. Please choose another time.`
    }

    const id = v7.generate()
    const now = new Date()

    await rvisit.save({
      visit: {
        id,
        date,
        time,
        customer: { id: customerId, name: customerName, mobile: customerMobile },
        rsagent: { id: 'agent-001', name: 'Maria Garcia' },
        property: { id: propertyId, name: propertyName, address: propertyAddress },
        confirmed: now,
        created: now,
        updated: now,
      },
    })

    return JSON.stringify({
      confirmed: true,
      visitId: id,
      propertyId,
      date,
      time,
      message: `Visit confirmed for ${date} at ${time}. A RS Inc agent will accompany you.`,
    })
  },
  {
    name: "book_visit",
    description: "Book a property visit for the customer at a specific date and time. A RS Inc real estate agent will be assigned to accompany them.",
    schema: z.object({
      propertyId: z.string().describe("The property ID to visit"),
      propertyName: z.string().describe("The property name"),
      propertyAddress: z.string().describe("The property address"),
      date: z.string().describe("Visit date in YYYY-MM-DD format"),
      time: z.string().describe("Visit time in HH:MM format"),
      customerId: z.string().describe("The customer ID"),
      customerName: z.string().describe("Name of the customer"),
      customerMobile: z.string().describe("Mobile number of the customer"),
    }),
  }
)
