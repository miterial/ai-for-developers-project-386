package com.example.booking.booking;

import java.sql.PreparedStatement;
import java.sql.Statement;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Repository;

@Repository
public class BookingRepository {

  private static final RowMapper<Booking> ROW_MAPPER =
      (rs, rowNum) ->
          new Booking(
              rs.getLong("id"),
              rs.getLong("meeting_type_id"),
              rs.getString("meeting_type_name"),
              rs.getString("guest_name"),
              rs.getObject("starts_at", OffsetDateTime.class).toInstant(),
              rs.getObject("ends_at", OffsetDateTime.class).toInstant());

  private final JdbcTemplate jdbcTemplate;

  public BookingRepository(JdbcTemplate jdbcTemplate) {
    this.jdbcTemplate = jdbcTemplate;
  }

  public List<Booking> findAllUpcoming(long ownerId, Instant now) {
    return jdbcTemplate.query(
        "SELECT b.id, b.meeting_type_id, mt.name AS meeting_type_name, b.guest_name,"
            + " b.starts_at, b.ends_at"
            + " FROM booking b"
            + " JOIN meeting_type mt ON mt.id = b.meeting_type_id"
            + " WHERE b.owner_id = ? AND b.starts_at > ?"
            + " ORDER BY b.starts_at ASC, b.id ASC",
        ROW_MAPPER,
        ownerId,
        OffsetDateTime.ofInstant(now, ZoneOffset.UTC));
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
