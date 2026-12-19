package com.example.booking.booking;

import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Repository;

@Repository
public class BookingRepository {

  private final JdbcTemplate jdbcTemplate;

  public BookingRepository(JdbcTemplate jdbcTemplate) {
    this.jdbcTemplate = jdbcTemplate;
  }

  public void lockCalendarOwner(long ownerId) {
    jdbcTemplate.queryForObject(
        "SELECT id FROM calendar_owner WHERE id = ? FOR UPDATE", Long.class, ownerId);
  }

  public boolean hasOverlap(long ownerId, Instant startsAt, Instant endsAt) {
    Long count =
        jdbcTemplate.queryForObject(
            "SELECT COUNT(*) FROM booking"
                + " WHERE owner_id = ? AND starts_at < ? AND ends_at > ?",
            Long.class,
            ownerId,
            toUtc(endsAt),
            toUtc(startsAt));
    return count != null && count > 0;
  }

  public List<BookingInterval> findIntervals(long ownerId) {
    return jdbcTemplate.query(
        "SELECT starts_at, ends_at FROM booking WHERE owner_id = ?",
        (rs, rowNum) -> mapInterval(rs),
        ownerId);
  }

  private static BookingInterval mapInterval(ResultSet rs) throws SQLException {
    return new BookingInterval(
        rs.getObject("starts_at", OffsetDateTime.class).toInstant(),
        rs.getObject("ends_at", OffsetDateTime.class).toInstant());
  }

  private static OffsetDateTime toUtc(Instant instant) {
    return OffsetDateTime.ofInstant(instant, ZoneOffset.UTC);
  }

  public long create(
      long ownerId, long meetingTypeId, String guestName, Instant startsAt, Instant endsAt) {
    KeyHolder keyHolder = new GeneratedKeyHolder();
    jdbcTemplate.update(
        connection -> {
          PreparedStatement statement =
              connection.prepareStatement(
                  "INSERT INTO booking (owner_id, meeting_type_id, guest_name, starts_at, ends_at)"
                      + " VALUES (?, ?, ?, ?, ?)",
                  Statement.RETURN_GENERATED_KEYS);
          statement.setLong(1, ownerId);
          statement.setLong(2, meetingTypeId);
          statement.setString(3, guestName);
          statement.setObject(4, OffsetDateTime.ofInstant(startsAt, ZoneOffset.UTC));
          statement.setObject(5, OffsetDateTime.ofInstant(endsAt, ZoneOffset.UTC));
          return statement;
        },
        keyHolder);
    Number key = keyHolder.getKey();
    if (key == null) {
      throw new IllegalStateException("Booking insert did not return an id");
    }
    return key.longValue();
  }
}
