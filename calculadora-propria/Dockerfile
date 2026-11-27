# A calculadora oficial da Receita Federal (regime regular) num contêiner, pra rodar no seu
# servidor (Railway, Render, Fly.io, uma VPS) sem o limite de chamadas da versão piloto.
# Ela baixa o código direto do GitHub da Receita, gera o banco de tabelas e sobe na porta 8080.
#
#   docker build -t calculadora-rtc calculadora-propria
#   docker run -p 8080:8080 calculadora-rtc
#   -> http://localhost:8080/api/calculadora   (Swagger: http://localhost:8080/api/swagger-ui.html)
#
# Pra atualizar quando a Receita lançar versão nova: refaça o build (pegue a tag em
# https://github.com/ReceitaFederal/calculadora-rtc-regime-regular/releases e passe em --build-arg VERSAO=...).

FROM eclipse-temurin:25-jdk AS build
ARG VERSAO=main
RUN apt-get update && apt-get install -y --no-install-recommends git ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /src
RUN git -c core.longpaths=true clone --depth 1 --branch "$VERSAO" https://github.com/ReceitaFederal/calculadora-rtc-regime-regular.git .
RUN chmod +x mvnw \
 && mkdir -p calculadora/db \
 && ./mvnw -q flyway:migrate -Dflyway.configFiles=./flyway/flyway-pro.conf --batch-mode --errors \
 && ./mvnw -q clean package -DskipTests --batch-mode

FROM eclipse-temurin:25-jre
WORKDIR /app
COPY --from=build /src/target/api-regime-geral.jar ./api-regime-geral.jar
COPY --from=build /src/calculadora/db ./calculadora/db
EXPOSE 8080
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=75"
CMD ["java", "-Dspring.profiles.active=offline", "-jar", "api-regime-geral.jar"]
