import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { Modules } from "@medusajs/framework/utils"
import { createCustomer, createPublishableHeaders } from "./helpers"

jest.setTimeout(180 * 1000)

const KEYS = ["date_of_birth", "date_of_birth_consent_at"]

medusaIntegrationTestRunner({
  testSuite: ({ api, getContainer }) => {
    describe("date of birth consent", () => {
      let publishable: Record<string, string>
      let customer: Awaited<ReturnType<typeof createCustomer>>

      const readMetadata = async () =>
        (
          await getContainer()
            .resolve(Modules.CUSTOMER)
            .retrieveCustomer(customer.id)
        ).metadata ?? {}

      const rejected = async (path: string, body: object, headers: object) => {
        const error = await api
          .post(path, body, { headers })
          .catch((e: any) => e)

        expect(error.response?.status).toBe(400)
      }

      beforeEach(async () => {
        publishable = (await createPublishableHeaders(getContainer())).headers
        customer = await createCustomer(api, getContainer(), publishable, {
          email: "dob@example.com",
        })
      })

      it("rejects both keys on the generic customer route", async () => {
        for (const path of [
          "/store/customers/me",
          "/store/customers/me/",
          "/Store/Customers/Me",
        ]) {
          for (const key of KEYS) {
            for (const value of ["1990-05-17", "", null]) {
              await rejected(
                path,
                { metadata: { [key]: value } },
                customer.headers
              )
            }
          }
        }

        const metadata = await readMetadata()

        KEYS.forEach((key) => expect(metadata).not.toHaveProperty(key))
      })

      it("rejects them when a customer is created", async () => {
        const register = await api.post("/auth/customer/emailpass/register", {
          email: "new@example.com",
          password: "test-password-123",
        })

        await rejected(
          "/store/customers",
          {
            email: "new@example.com",
            metadata: { date_of_birth: "1990-05-17" },
          },
          {
            ...publishable,
            authorization: `Bearer ${register.data.token}`,
          }
        )
      })

      it("still allows other metadata on the generic route", async () => {
        await api.post(
          "/store/customers/me",
          { metadata: { favourite: "spinach" } },
          { headers: customer.headers }
        )

        expect(await readMetadata()).toHaveProperty("favourite", "spinach")
      })

      it("writes date and consent time together, and deletes both", async () => {
        const path = "/store/customers/me/date-of-birth"

        await rejected(
          path,
          { date_of_birth: "1990-05-17" },
          customer.headers
        )

        await api.post(
          path,
          { date_of_birth: "1990-05-17", consent: true },
          { headers: customer.headers }
        )

        let metadata = await readMetadata()

        expect(metadata.date_of_birth).toBe("1990-05-17")
        expect(metadata.date_of_birth_consent_at).toEqual(expect.any(String))

        await api.delete(path, { headers: customer.headers })
        metadata = await readMetadata()

        KEYS.forEach((key) => expect(metadata).not.toHaveProperty(key))
      })

      it("requires a signed-in customer", async () => {
        const error = await api
          .post(
            "/store/customers/me/date-of-birth",
            { date_of_birth: "1990-05-17", consent: true },
            { headers: publishable }
          )
          .catch((e: any) => e)

        expect(error.response?.status).toBe(401)
      })
    })
  },
})
