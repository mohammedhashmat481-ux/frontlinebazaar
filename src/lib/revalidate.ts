import { revalidatePath } from "next/cache";
import { invalidatePublicCache } from "./public-data";

export async function refreshPublicPages(): Promise<void> {
  await invalidatePublicCache();
  try {
    revalidatePath("/");
    revalidatePath("/credit-cards");
    revalidatePath("/calculators");
    revalidatePath("/privacy-policy");
    revalidatePath("/terms");
  } catch {
    // Outside Next.js request context (e.g. unit tests)
  }
}
