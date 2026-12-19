package com.example.booking;

import static org.assertj.core.api.Assertions.assertThat;

import com.example.booking.meetingtype.MeetingType;
import com.example.booking.meetingtype.MeetingTypeDraft;
import com.example.booking.meetingtype.MeetingTypeService;
import java.nio.file.Path;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.boot.WebApplicationType;
import org.springframework.boot.builder.SpringApplicationBuilder;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.jdbc.core.JdbcTemplate;

class PersistenceRestartTest {

  @TempDir Path tempDir;

  @Test
  void keepsMeetingTypesAndSeedAcrossRestarts() {
    String url = databaseUrl();

    long firstId;
    try (ConfigurableApplicationContext context = start(url)) {
      MeetingTypeService service = context.getBean(MeetingTypeService.class);
      MeetingType created = service.create(new MeetingTypeDraft("Intro call", "A short hello", 30));
      firstId = created.id();
      assertThat(firstId).isEqualTo(1);
      assertThat(ownerCount(context)).isEqualTo(1);
    }

    try (ConfigurableApplicationContext context = start(url)) {
      MeetingTypeService service = context.getBean(MeetingTypeService.class);
      List<MeetingType> meetingTypes = service.list();
      assertThat(meetingTypes)
          .containsExactly(new MeetingType(1, "Intro call", "A short hello", 30));
      assertThat(ownerCount(context)).isEqualTo(1);
      JdbcTemplate jdbcTemplate = context.getBean(JdbcTemplate.class);
      assertThat(
              jdbcTemplate.queryForObject(
                  "SELECT display_name FROM calendar_owner WHERE id = 1", String.class))
          .isEqualTo("Calendar owner");

      MeetingType second = service.create(new MeetingTypeDraft("Follow-up", null, 45));
      assertThat(second.id()).isEqualTo(2);
    }

    try (ConfigurableApplicationContext context = start(url)) {
      MeetingTypeService service = context.getBean(MeetingTypeService.class);
      assertThat(service.list())
          .containsExactly(
              new MeetingType(1, "Intro call", "A short hello", 30),
              new MeetingType(2, "Follow-up", null, 45));
      assertThat(ownerCount(context)).isEqualTo(1);
    }
  }

  private long ownerCount(ConfigurableApplicationContext context) {
    Long count =
        context
            .getBean(JdbcTemplate.class)
            .queryForObject("SELECT COUNT(*) FROM calendar_owner", Long.class);
    return count == null ? 0 : count;
  }

  private String databaseUrl() {
    return "jdbc:h2:file:"
        + tempDir.resolve("booking").toAbsolutePath().toString().replace('\\', '/')
        + ";LOCK_TIMEOUT=10000";
  }

  private ConfigurableApplicationContext start(String url) {
    return new SpringApplicationBuilder(BookingApplication.class)
        .web(WebApplicationType.NONE)
        .run(
            "--spring.datasource.url=" + url,
            "--spring.main.banner-mode=off",
            "--logging.level.root=WARN");
  }
}
