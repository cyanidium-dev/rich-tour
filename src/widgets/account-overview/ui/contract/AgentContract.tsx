import { formatErrorDetails } from "@/shared/lib";
import { AnimatedWrapper, Container, fadeInAnimation, MainButton } from "@/shared/ui";
import { getSiteContacts, getSiteSettings } from "@/entities/site-content/server";

/** Without contacts the block keeps its contract links and points agents to a manager. */
async function loadContractEmail(): Promise<string | undefined> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- The Sanity contacts document may be missing its configured email.
    return (await getSiteContacts())?.email?.trim() || undefined;
  } catch (error) {
    console.error("Contract email could not be loaded:", formatErrorDetails(error));
    return undefined;
  }
}

export default async function AgentContract() {
  const [data, email] = await Promise.all([getSiteSettings(), loadContractEmail()]);

  const agentUrl = data?.agentContract?.asset?.url;
  const touristUrl = data?.touristContract?.asset?.url;
  // React omits href for null and undefined alike.
  const telegramUrl = data?.telegram ?? undefined;

  return (
    <section className="mb-[60px] xl:mb-[86px]">
      <Container className="flex flex-col gap-x-5 md:flex-row">
        <div className="flex-col justify-between gap-x-5 md:flex md:w-[calc(60%-10px)]">
          <div>
            <AnimatedWrapper
              animation={fadeInAnimation({ y: 30 })}
              as="h2"
              className="mb-7 text-32med xl:text-48med"
            >
              Необхідна інформація
            </AnimatedWrapper>
            <AnimatedWrapper
              animation={fadeInAnimation({ y: 30, delay: 0.4 })}
              as="p"
              className="mb-8 md:mb-0 lg:max-w-[560px]"
            >
              Для співпраці потрібно підписати договір. Агентський договір та зразок договору з
              туристом можна завантажити нижче. Підписати договір також можна через систему 
              &quot;Вчасно&quot;. (для підписання договору через &quot;Вчасно&quot;{" "}
              {email ? (
                <>
                  напишіть запит на пошту{" "}
                  <a
                    href={`mailto:${email}`}
                    className="text-hyperlink underline hover:text-hyperlink-hover"
                  >
                    {email}
                  </a>{" "}
                </>
              ) : (
                "зверніться до менеджера Rich Tour "
              )}
              для присвоєння номеру договору)
            </AnimatedWrapper>
          </div>
        </div>
        <div className="md:w-[calc(40%-10px)]">
          <AnimatedWrapper
            animation={fadeInAnimation({ x: 30 })}
            viewport={{ once: true, amount: 0.8 }}
          >
            <a
              href={agentUrl}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="mx-auto mb-3 block md:mx-0 lg:mb-4"
            >
              <MainButton className="mx-auto h-14 w-full max-w-[550px] text-14med md:mx-0">
                Завантажити договір агента
              </MainButton>
            </a>
            <a
              href={touristUrl}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="mb-3 block lg:mb-4"
            >
              <MainButton
                variant="ghost red"
                className="mx-auto h-14 w-full max-w-[550px] text-14med md:mx-0"
              >
                Завантажити договір з туристом
              </MainButton>
            </a>
            <a
              href={telegramUrl}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="block md:mb-3"
            >
              <MainButton
                variant="ghost red"
                className="mx-auto h-14 w-full max-w-[550px] text-14med md:mx-0"
              >
                Доєднатися до телеграм каналу
              </MainButton>
            </a>
          </AnimatedWrapper>
        </div>
      </Container>
    </section>
  );
}
