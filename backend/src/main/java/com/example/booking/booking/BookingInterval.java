package com.example.booking.booking;

import java.time.Instant;

public record BookingInterval(Instant startsAt, Instant endsAt) {}
