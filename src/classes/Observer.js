import { AEARTH, DTR, FLAT, RTD } from '../constants'
import  { julian } from '../utilities/julian'
import DateDelta from '../utilities/DateDelta'

import {
  validateYear,
  validateMonth,
  validateDate,
  validateHour,
  validateMinute,
  validateSecond,
  validateLatitude,
  validateLongitude,
  validateNumber,
} from '../utilities/validators'

export default class Observer {
  constructor({
    latitude = 0.00, longitude = 0.00, height = 0.00,
    year=0, month=0, day=0, hours=0, minutes=0, seconds=0,
    julianDate=null // New parameter: direct Julian date input
  }={}) {
    // Assumes UTC time OR direct Julian date input
    // * int year (> 0 C.E.) - required if julianDate not provided
    // * int month (0 - 11 || 0 = January, 11 = December) - required if julianDate not provided
    // * int day (1 - 31) - required if julianDate not provided
    // * int hours (0 - 23) - required if julianDate not provided
    // * int minutes (0 - 59) - required if julianDate not provided
    // * int seconds (0 - 59) - required if julianDate not provided
    // * float julianDate - Julian date (if provided, skips UTC conversion for performance)
    // * float latitude (-90 - +90)
    // * float longitude (-180 - +180)
    // * float height

    // If julianDate is provided, use it directly; otherwise use UTC components
    if (julianDate !== null && julianDate !== undefined) {
      // Store the Julian date directly
      this.julianDate = julianDate
      // Set default values for UTC components (these won't be used for calculations)
      this.year = 2000 // Use a valid year to pass validation
      this.month = 0
      this.day = 1
      this.hours = 0
      this.minutes = 0
      this.seconds = 0
    } else {
      // Use UTC components as before
      this.year = validateYear(year)
      this.month = validateMonth(month) // Reconcile month to use 1 - 12 range with legacy code
      this.day = validateDate(day)
      this.hours = validateHour(hours)
      this.minutes = validateMinute(minutes)
      this.seconds = validateSecond(seconds)
      this.julianDate = null
    }
    this.latitude = validateLatitude(latitude)
    this.longitude = validateLongitude(longitude)
    this.height = validateNumber(height)

    this.glat = latitude // geodetic latitude
    this.tlat // calculated geocentric latitude
    this.tlong = longitude
    this.trho // calculated
    this.height = height
    this.attemp = 12.0,	/* atmospheric temperature, degrees Centigrade */ // input for kinit
    this.atpress = 1010.0, /* atmospheric pressure, millibars */ // input for kinit

    this.initialize = this.initialize.bind(this)
    this.CalculateDates = this.CalculateDates.bind(this)

    this.initialize()

    this.Date = this.CalculateDates()
  }

  initialize() {
    // assigns tlat and trho
    /* Reduction from geodetic latitude to geocentric latitude
    * AA page K5
    */
    let a, b, fl, co, si, u; // double

    u = this.glat * DTR;

    co = Math.cos(u);
    si = Math.sin(u);
    fl = 1.0 - 1.0 / FLAT;
    fl = fl*fl;
    si = si*si;
    u = 1.0/Math.sqrt( co*co + fl*si );
    a = AEARTH*u + this.height;
    b = AEARTH*fl*u  +  this.height;

    this.trho = Math.sqrt( a*a*co*co + b*b*si );
    this.tlat = RTD * Math.acos( a*co/this.trho );

    if( this.glat < 0.0 ) {
      this.tlat = -this.tlat;
    }

    this.trho /= AEARTH;
  }

  CalculateDates() {
    let date = {}
    
    if (this.julianDate !== null && this.julianDate !== undefined) {
      // Use the provided Julian date directly
      date.julian = this.julianDate
      // Don't convert to UTC immediately - use lazy conversion
      date._utcDate = null // Private property for caching
      date._dateString = null // Private property for caching
      
      // Create a getter for utc that converts on-demand
      Object.defineProperty(date, 'utc', {
        get: function() {
          if (this._utcDate === null) {
            this._utcDate = julian.calcUniversalDate(this.julian)
          }
          return this._utcDate
        },
        configurable: true
      })
      
      // Create a getter for dateString that converts on-demand
      Object.defineProperty(date, 'dateString', {
        get: function() {
          if (this._dateString === null) {
            this._dateString = this.utc.toDateString()
          }
          return this._dateString
        },
        configurable: true
      })
    } else {
      // Use UTC components as before
      const dateObject = { year: this.year, month: this.month, day: this.day, hours: this.hours, minutes: this.minutes, seconds: this.seconds }
      date.utc = new Date(Date.UTC(this.year, this.month, this.day, this.hours, this.minutes, this.seconds))
      date.dateString = date.utc.toDateString()
      date.julian = julian.calcJulianDate({...dateObject, month: dateObject.month + 1}) // month + 1 for formula
    }
    
    // Calculate derived Julian dates (these are the same regardless of input method)
    date.j2000 = julian.calcJ2000(date.julian)
    date.b1950 = julian.calcB1950(date.julian)
    date.j1900 = julian.calcJ1900(date.julian)
    date.universalJulian = new DateDelta().CalcUniversal(date.julian, date.j2000)
    date.universalDate = julian.calcUniversalDate(date.universalJulian)

    return date
  }
}
