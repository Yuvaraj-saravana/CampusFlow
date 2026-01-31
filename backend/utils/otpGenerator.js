class OTPGenerator {
  generateOTP(length = 6) {
    const digits = '0123456789';
    let OTP = '';
    
    for (let i = 0; i < length; i++) {
      OTP += digits[Math.floor(Math.random() * 10)];
    }
    
    return OTP;
  }

  generateExpiryTime(minutes = 10) {
    return new Date(Date.now() + minutes * 60 * 1000);
  }

  isOTPExpired(expiryTime) {
    return new Date() > expiryTime;
  }

  generateNumericOTP(length = 6) {
    return this.generateOTP(length);
  }

  generateAlphanumericOTP(length = 8) {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let OTP = '';
    
    for (let i = 0; i < length; i++) {
      OTP += chars[Math.floor(Math.random() * chars.length)];
    }
    
    return OTP;
  }

  generateSecureOTP(length = 6) {
    const crypto = require('crypto');
    
    if (length <= 0) {
      throw new Error('OTP length must be greater than 0');
    }
    
    // Generate random bytes and convert to numeric OTP
    const bytes = crypto.randomBytes(Math.ceil(length / 2));
    let otp = bytes.toString('hex').slice(0, length);
    
    // Ensure all characters are digits
    let numericOTP = '';
    for (let i = 0; i < otp.length; i++) {
      numericOTP += (otp.charCodeAt(i) % 10).toString();
    }
    
    return numericOTP.slice(0, length);
  }

  validateOTP(inputOTP, storedOTP) {
    return inputOTP === storedOTP;
  }

  generateOTPWithExpiry(length = 6, expiryMinutes = 10) {
    return {
      otp: this.generateSecureOTP(length),
      expiresAt: this.generateExpiryTime(expiryMinutes),
      length: length,
      generatedAt: new Date()
    };
  }
}

module.exports = new OTPGenerator();
