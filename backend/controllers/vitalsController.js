const DailyVitals = require('../models/DailyVitals');
const { analyzeVital } = require('../config/healthThresholds');
const HealthProfile = require('../models/HealthProfile');

class VitalsController {
  // Log daily vitals
  async logVitals(req, res) {
    try {
      const { userId } = req.user;
      const {
        date,
        bloodPressure,
        bloodSugar,
        weight,
        height,
        cholesterol,
        symptoms,
        medications,
        lifestyle,
        notes
      } = req.body;

      // Find or create today's vitals record
      const vitalDate = date ? new Date(date) : new Date();
      vitalDate.setHours(0, 0, 0, 0);

      let vitals = await DailyVitals.findOne({
        userId,
        date: vitalDate,
        isDeleted: false
      });

      if (!vitals) {
        vitals = new DailyVitals({
          userId,
          date: vitalDate
        });
      }

      // Update vitals data
      if (bloodPressure) {
        vitals.bloodPressure = {
          ...vitals.bloodPressure,
          ...bloodPressure,
          recordedAt: new Date()
        };
      }

      if (bloodSugar) {
        if (bloodSugar.fasting) {
          vitals.bloodSugar.fasting = {
            ...vitals.bloodSugar.fasting,
            ...bloodSugar.fasting,
            recordedAt: new Date()
          };
        }
        if (bloodSugar.postMeal) {
          vitals.bloodSugar.postMeal = {
            ...vitals.bloodSugar.postMeal,
            ...bloodSugar.postMeal,
            recordedAt: new Date()
          };
        }
        if (bloodSugar.bedtime) {
          vitals.bloodSugar.bedtime = {
            ...vitals.bloodSugar.bedtime,
            ...bloodSugar.bedtime,
            recordedAt: new Date()
          };
        }
      }

      if (weight) {
        vitals.weight = {
          ...vitals.weight,
          ...weight,
          recordedAt: new Date()
        };
      }

      if (height) {
        vitals.height = height;
      }

      if (cholesterol) {
        vitals.cholesterol = {
          ...vitals.cholesterol,
          ...cholesterol,
          recordedAt: new Date()
        };
      }

      if (symptoms) {
        vitals.symptoms = symptoms;
      }

      if (medications) {
        vitals.medications = medications;
      }

      if (lifestyle) {
        vitals.lifestyle = {
          ...vitals.lifestyle,
          ...lifestyle
        };
      }

      // Perform analysis
      const analysis = await this.performVitalsAnalysis(vitals, userId);
      vitals.analysis = analysis;

      await vitals.save();

      res.json({
        success: true,
        data: {
          vitals,
          analysis,
          message: 'Vitals logged successfully'
        }
      });
    } catch (error) {
      console.error('Log Vitals Error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to log vitals'
      });
    }
  }

  // Get today's vitals
  async getTodaysVitals(req, res) {
    try {
      const { userId } = req.user;

      const vitals = await DailyVitals.findTodaysVitals(userId);

      res.json({
        success: true,
        data: {
          vitals: vitals || null,
          hasData: !!vitals
        }
      });
    } catch (error) {
      console.error('Get Today Vitals Error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to retrieve today\'s vitals'
      });
    }
  }

  // Get vitals history
  async getVitalsHistory(req, res) {
    try {
      const { userId } = req.user;
      const { days = 30, startDate, endDate, vitalType } = req.query;

      let vitals;

      if (startDate && endDate) {
        vitals = await DailyVitals.findByUserAndDateRange(
          userId,
          new Date(startDate),
          new Date(endDate)
        );
      } else {
        vitals = await DailyVitals.getVitalsHistory(userId, parseInt(days));
      }

      // Filter by vital type if specified
      if (vitalType) {
        vitals = vitals.filter(v => v[vitalType] && Object.keys(v[vitalType]).length > 0);
      }

      res.json({
        success: true,
        data: {
          vitals,
          count: vitals.length,
          period: { days, startDate, endDate }
        }
      });
    } catch (error) {
      console.error('Get Vitals History Error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to retrieve vitals history'
      });
    }
  }

  // Get vitals trends for visualization
  async getVitalsTrends(req, res) {
    try {
      const { userId } = req.user;
      const { vitalType = 'bloodPressure', days = 7 } = req.query;

      const trends = await DailyVitals.getVitalsTrends(userId, vitalType, parseInt(days));

      // Format data for charts
      const formattedTrends = this.formatTrendsData(trends, vitalType);

      res.json({
        success: true,
        data: {
          trends: formattedTrends,
          vitalType,
          period: parseInt(days)
        }
      });
    } catch (error) {
      console.error('Get Vitals Trends Error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to retrieve vitals trends'
      });
    }
  }

  // Analyze specific vital reading
  async analyzeVitalReading(req, res) {
    try {
      const { vitalType, values } = req.body;
      const { userId } = req.user;

      // Get user profile for personalized analysis
      const userProfile = await HealthProfile.findOne({ userId });

      const analysis = analyzeVital(vitalType, values, userProfile?.personalInfo || {});

      res.json({
        success: true,
        data: {
          analysis,
          vitalType,
          values
        }
      });
    } catch (error) {
      console.error('Analyze Vital Error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to analyze vital reading'
      });
    }
  }

  // Quick vital entry (single vital type)
  async quickVitalEntry(req, res) {
    try {
      const { userId } = req.user;
      const { vitalType, values, notes } = req.body;

      const today = new Date();
      today.setHours(0, 0, 0, 0);

      let vitals = await DailyVitals.findOne({
        userId,
        date: today,
        isDeleted: false
      });

      if (!vitals) {
        vitals = new DailyVitals({ userId, date: today });
      }

      // Add the specific vital
      switch (vitalType) {
        case 'bloodPressure':
          vitals.bloodPressure = {
            ...values,
            recordedAt: new Date(),
            notes
          };
          break;
        case 'bloodSugar':
          if (values.type === 'fasting') {
            vitals.bloodSugar.fasting = {
              value: values.value,
              recordedAt: new Date(),
              notes
            };
          } else if (values.type === 'postMeal') {
            vitals.bloodSugar.postMeal = {
              value: values.value,
              mealType: values.mealType,
              hoursAfterMeal: values.hoursAfterMeal,
              recordedAt: new Date(),
              notes
            };
          }
          break;
        case 'weight':
          vitals.weight = {
            value: values.value,
            unit: values.unit || 'kg',
            recordedAt: new Date(),
            notes
          };
          break;
        case 'cholesterol':
          vitals.cholesterol = {
            ...values,
            recordedAt: new Date(),
            notes
          };
          break;
      }

      // Get user profile for analysis
      const userProfile = await HealthProfile.findOne({ userId });

      // Analyze the specific vital
      const analysis = analyzeVital(vitalType, values, userProfile?.personalInfo || {});

      // Update analysis in vitals record
      if (!vitals.analysis) vitals.analysis = {};
      vitals.analysis[`${vitalType}Analysis`] = analysis;

      await vitals.save();

      res.json({
        success: true,
        data: {
          vitals,
          analysis,
          message: `${vitalType} logged successfully`
        }
      });
    } catch (error) {
      console.error('Quick Vital Entry Error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to log vital'
      });
    }
  }

  // Get vitals summary for dashboard
  async getVitalsSummary(req, res) {
    try {
      const { userId } = req.user;

      // Get today's vitals
      const todaysVitals = await DailyVitals.findTodaysVitals(userId);

      // Get last 7 days for trends
      const last7Days = await DailyVitals.getVitalsHistory(userId, 7);

      // Calculate summary statistics
      const summary = this.calculateVitalsSummary(last7Days, todaysVitals);

      res.json({
        success: true,
        data: {
          summary,
          todaysVitals,
          recentReadings: last7Days.slice(0, 3)
        }
      });
    } catch (error) {
      console.error('Get Vitals Summary Error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to retrieve vitals summary'
      });
    }
  }

  // Delete vitals record
  async deleteVitals(req, res) {
    try {
      const { userId } = req.user;
      const { vitalsId } = req.params;

      const vitals = await DailyVitals.findOne({
        _id: vitalsId,
        userId,
        isDeleted: false
      });

      if (!vitals) {
        return res.status(404).json({
          success: false,
          error: 'Vitals record not found'
        });
      }

      vitals.isDeleted = true;
      await vitals.save();

      res.json({
        success: true,
        message: 'Vitals record deleted successfully'
      });
    } catch (error) {
      console.error('Delete Vitals Error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to delete vitals record'
      });
    }
  }

  // Helper method to perform comprehensive vitals analysis
  async performVitalsAnalysis(vitals, userId) {
    const analysis = {};

    // Get user profile for personalized analysis
    const userProfile = await HealthProfile.findOne({ userId });
    const personalInfo = userProfile?.personalInfo || {};

    // Analyze blood pressure
    if (vitals.bloodPressure?.systolic && vitals.bloodPressure?.diastolic) {
      analysis.bloodPressureAnalysis = analyzeVital('blood_pressure', {
        systolic: vitals.bloodPressure.systolic,
        diastolic: vitals.bloodPressure.diastolic
      }, personalInfo);
    }

    // Analyze blood sugar
    if (vitals.bloodSugar?.fasting?.value) {
      analysis.bloodSugarAnalysis = analysis.bloodSugarAnalysis || {};
      analysis.bloodSugarAnalysis.fasting = analyzeVital('blood_sugar', {
        value: vitals.bloodSugar.fasting.value,
        type: 'fasting'
      }, personalInfo);
    }

    if (vitals.bloodSugar?.postMeal?.value) {
      analysis.bloodSugarAnalysis = analysis.bloodSugarAnalysis || {};
      analysis.bloodSugarAnalysis.postMeal = analyzeVital('blood_sugar', {
        value: vitals.bloodSugar.postMeal.value,
        type: 'post_meal'
      }, personalInfo);
    }

    // Analyze weight/BMI
    if (vitals.weight?.value && vitals.height?.value) {
      const weightInKg = vitals.weight.unit === 'lbs' ? vitals.weight.value * 0.453592 : vitals.weight.value;
      const heightInM = vitals.height.unit === 'inches' ? vitals.height.value * 0.0254 : vitals.height.value / 100;
      const bmi = weightInKg / (heightInM ** 2);

      analysis.weightAnalysis = analyzeVital('weight_bmi', {
        weight: vitals.weight.value,
        height: vitals.height.value,
        bmi
      }, personalInfo);
    }

    // Analyze cholesterol
    if (vitals.cholesterol?.total || vitals.cholesterol?.ldl || vitals.cholesterol?.hdl) {
      analysis.cholesterolAnalysis = analyzeVital('cholesterol', vitals.cholesterol, personalInfo);
    }

    return analysis;
  }

  // Helper method to format trends data for visualization
  formatTrendsData(trends, vitalType) {
    return trends.map(trend => {
      const data = {
        date: trend.date,
        formattedDate: trend.date.toLocaleDateString()
      };

      switch (vitalType) {
        case 'bloodPressure':
          if (trend.bloodPressure) {
            data.systolic = trend.bloodPressure.systolic;
            data.diastolic = trend.bloodPressure.diastolic;
            data.pulse = trend.bloodPressure.pulse;
          }
          break;
        case 'bloodSugar':
          if (trend.bloodSugar) {
            data.fasting = trend.bloodSugar.fasting?.value;
            data.postMeal = trend.bloodSugar.postMeal?.value;
            data.bedtime = trend.bloodSugar.bedtime?.value;
          }
          break;
        case 'weight':
          if (trend.weight) {
            data.weight = trend.weight.value;
            data.unit = trend.weight.unit;
          }
          if (trend.calculatedBMI) {
            data.bmi = parseFloat(trend.calculatedBMI);
          }
          break;
        case 'cholesterol':
          if (trend.cholesterol) {
            data.total = trend.cholesterol.total;
            data.ldl = trend.cholesterol.ldl;
            data.hdl = trend.cholesterol.hdl;
            data.triglycerides = trend.cholesterol.triglycerides;
          }
          break;
      }

      return data;
    }).filter(item => Object.keys(item).length > 2); // Filter out entries with no data
  }

  // Helper method to calculate summary statistics
  calculateVitalsSummary(recentVitals, todaysVitals) {
    const summary = {
      totalReadings: recentVitals.length,
      todayLogged: !!todaysVitals,
      trends: {},
      alerts: []
    };

    if (recentVitals.length > 0) {
      // Calculate BP trends
      const bpReadings = recentVitals.filter(v => v.bloodPressure?.systolic).map(v => v.bloodPressure);
      if (bpReadings.length > 1) {
        const avgSystolic = bpReadings.reduce((sum, bp) => sum + bp.systolic, 0) / bpReadings.length;
        const avgDiastolic = bpReadings.reduce((sum, bp) => sum + bp.diastolic, 0) / bpReadings.length;
        summary.trends.bloodPressure = {
          avgSystolic: Math.round(avgSystolic),
          avgDiastolic: Math.round(avgDiastolic),
          readingsCount: bpReadings.length
        };
      }

      // Calculate blood sugar trends
      const bsReadings = recentVitals.filter(v => v.bloodSugar?.fasting?.value).map(v => v.bloodSugar.fasting.value);
      if (bsReadings.length > 1) {
        const avgFasting = bsReadings.reduce((sum, bs) => sum + bs, 0) / bsReadings.length;
        summary.trends.bloodSugar = {
          avgFasting: Math.round(avgFasting),
          readingsCount: bsReadings.length
        };
      }

      // Check for concerning trends
      if (todaysVitals?.analysis) {
        const analysis = todaysVitals.analysis;
        if (analysis.bloodPressureAnalysis?.category === 'alert' || analysis.bloodPressureAnalysis?.category === 'danger') {
          summary.alerts.push({
            type: 'blood_pressure',
            message: analysis.bloodPressureAnalysis.feedback,
            priority: 'high'
          });
        }
      }
    }

    return summary;
  }
}

module.exports = new VitalsController();