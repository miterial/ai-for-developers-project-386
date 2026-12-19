package com.example.booking.availability;

import java.util.List;

public record AvailabilityResponse(String timeZone, List<AvailabilityDayResponse> days) {}
