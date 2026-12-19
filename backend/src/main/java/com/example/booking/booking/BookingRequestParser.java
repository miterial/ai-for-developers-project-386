package com.example.booking.booking;

import com.example.booking.api.RequestValidationException;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.format.DateTimeParseException;
import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Set;
import tools.jackson.databind.JsonNode;

final class BookingRequestParser {

  private static final Set<String> ALLOWED_FIELDS =
      Set.of("meetingTypeId", "guestName", "startsAt");
  private static final int MAX_GUEST_NAME_LENGTH = 200;

  private BookingRequestParser() {}

  static BookingDraft parse(JsonNode body) {
    if (body == null || !body.isObject()) {
      throw new RequestValidationException(Map.of());
    }

    Iterator<String> fieldNames = body.propertyNames().iterator();
    while (fieldNames.hasNext()) {
      if (!ALLOWED_FIELDS.contains(fieldNames.next())) {
        throw new RequestValidationException(Map.of());
      }
    }

    Map<String, String> errors = new LinkedHashMap<>();
    Long meetingTypeId = parseMeetingTypeId(body.get("meetingTypeId"), errors);
    String guestName = parseGuestName(body.get("guestName"), errors);
    Instant startsAt = parseStartsAt(body.get("startsAt"), errors);

    if (!errors.isEmpty()) {
      throw new RequestValidationException(errors);
    }
    return new BookingDraft(meetingTypeId, guestName, startsAt);
  }

  private static Long parseMeetingTypeId(JsonNode node, Map<String, String> errors) {
    if (node == null || node.isNull()) {
      errors.put("meetingTypeId", "Meeting type is required");
      return null;
    }
    if (!node.isIntegralNumber() || !node.canConvertToLong()) {
      errors.put("meetingTypeId", "Meeting type must be a positive integer");
      return null;
    }
    long meetingTypeId = node.longValue();
    if (meetingTypeId <= 0) {
      errors.put("meetingTypeId", "Meeting type must be a positive integer");
      return null;
    }
    return meetingTypeId;
  }

  private static String parseGuestName(JsonNode node, Map<String, String> errors) {
    if (node == null || node.isNull()) {
      errors.put("guestName", "Name is required");
      return null;
    }
    if (!node.isString()) {
      errors.put("guestName", "Name must be a string");
      return null;
    }
    String guestName = node.asText().trim();
    if (guestName.isEmpty()) {
      errors.put("guestName", "Name is required");
      return null;
    }
    if (guestName.length() > MAX_GUEST_NAME_LENGTH) {
      errors.put("guestName", "Name must be at most 200 characters");
      return null;
    }
    return guestName;
  }

  private static Instant parseStartsAt(JsonNode node, Map<String, String> errors) {
    if (node == null || node.isNull()) {
      errors.put("startsAt", "Start time is required");
      return null;
    }
    if (!node.isString()) {
      errors.put("startsAt", "Start time must be an ISO-8601 instant with an offset");
      return null;
    }
    try {
      return OffsetDateTime.parse(node.asText()).toInstant();
    } catch (DateTimeParseException exception) {
      errors.put("startsAt", "Start time must be an ISO-8601 instant with an offset");
      return null;
    }
  }
}
