FROM eclipse-temurin:21-jdk-alpine AS build
WORKDIR /app
COPY . .
RUN chmod +x gradlew 2>/dev/null || true
RUN ./gradlew bootJar --no-daemon -x test 2>/dev/null || gradle bootJar --no-daemon -x test

FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
RUN addgroup -S hfl && adduser -S hfl -G hfl
COPY --from=build /app/build/libs/hfl-backend.jar app.jar
RUN chown hfl:hfl app.jar
USER hfl
EXPOSE 8080
ENTRYPOINT ["java", "-XX:+UseZGC", "-XX:MaxRAMPercentage=75", "-jar", "app.jar"]
