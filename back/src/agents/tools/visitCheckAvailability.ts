import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { container } from "@danielfroz/sloth";
import { Types } from "@/types.ts";

export const visitCheckAvailability = tool(
  async ({ propertyId, date }) => {
    const log = container.resolve(Types.Log)
    const rvisit = container.resolve(Types.Repos.Visit)

    log.info({ msg: 'checking availability', propertyId, date })

    const visits = await rvisit.list({ propertyId })
    const bookedOnDate = visits.filter(v => v.date === date)

    const allSlots = [
      "09:00", "10:00", "11:00", "12:00",
      "14:00", "15:00", "16:00", "17:00",
    ]

    const bookedSlots = bookedOnDate.map(v => v.time)
    const availableSlots = allSlots.filter(s => !bookedSlots.includes(s))

    if(availableSlots.length === 0) {
      return `No available slots on ${date}. Please try a different date.`
    }

    return JSON.stringify({
      date,
      propertyId,
      availableSlots,
    })
  },
  {
    name: "check_availability",
    description: "Check available time slots for a property visit on a specific date.",
    schema: z.object({
      propertyId: z.string().describe("The property ID to check availability for"),
      date: z.string().describe("The date to check in YYYY-MM-DD format"),
    }),
  }
)
