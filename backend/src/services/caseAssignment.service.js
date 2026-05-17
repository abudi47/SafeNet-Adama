const { User, Case } = require('../models');

/**
 * Case Assignment Service
 * Provides intelligent assignment suggestions based on workload, expertise, and location
 */

/**
 * Calculate distance between two points using Haversine formula
 */
function calculateDistance(point1, point2) {
  if (!point1 || !point2) return Infinity;
  
  const R = 6371; // Earth's radius in km
  const dLat = (point2.lat - point1.lat) * Math.PI / 180;
  const dLng = (point2.lng - point1.lng) * Math.PI / 180;
  
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(point1.lat * Math.PI / 180) * Math.cos(point2.lat * Math.PI / 180) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Get assignment suggestions for a case
 * @param {Object} caseDoc - Case document
 * @returns {Array} Array of suggested officers with scores
 */
async function getAssignmentSuggestions(caseDoc) {
  try {
    // Get all active investigators at the case's station
    const investigators = await User.find({
      stationId: caseDoc.stationId,
      role: { $in: ['investigator', 'officer'] },
      status: 'active'
    }).lean();

    if (investigators.length === 0) {
      return [];
    }

    // OPTIMIZED: Single aggregation query to get all case statistics for all investigators
    const investigatorIds = investigators.map(inv => inv._id);
    
    const caseStats = await Case.aggregate([
      {
        $match: {
          assignedOfficerIds: { $in: investigatorIds }
        }
      },
      {
        $facet: {
          activeCases: [
            {
              // Only count cases the officer is currently working on.
              // Once a case moves to under_review (sent to commander),
              // pending_closure, closed, or rejected, it is no longer part
              // of the officer's active workload for assignment scoring.
              $match: {
                status: { $in: ['assigned', 'investigating'] }
              }
            },
            { $unwind: '$assignedOfficerIds' },
            {
              $group: {
                _id: '$assignedOfficerIds',
                count: { $sum: 1 }
              }
            }
          ],
          totalCases: [
            { $unwind: '$assignedOfficerIds' },
            {
              $group: {
                _id: '$assignedOfficerIds',
                total: { $sum: 1 }
              }
            }
          ],
          closedCases: [
            {
              $match: {
                status: 'closed'
              }
            },
            { $unwind: '$assignedOfficerIds' },
            {
              $group: {
                _id: '$assignedOfficerIds',
                count: { $sum: 1 }
              }
            }
          ]
        }
      }
    ]);

    // Create lookup maps for O(1) access
    const activeMap = new Map(
      caseStats[0].activeCases.map(item => [item._id.toString(), item.count])
    );
    const totalMap = new Map(
      caseStats[0].totalCases.map(item => [item._id.toString(), item.total])
    );
    const closedMap = new Map(
      caseStats[0].closedCases.map(item => [item._id.toString(), item.count])
    );

    // Calculate scores for each investigator (now without database queries)
    const suggestions = investigators.map((investigator) => {
      let score = 100;
      const reasons = [];
      const invId = investigator._id.toString();

      // Factor 1: Current workload (most important)
      const activeCases = activeMap.get(invId) || 0;

      if (activeCases === 0) {
        score += 30;
        reasons.push('No active cases');
      } else if (activeCases <= 2) {
        score += 20;
        reasons.push(`Low workload (${activeCases} cases)`);
      } else if (activeCases <= 4) {
        score += 10;
        reasons.push(`Moderate workload (${activeCases} cases)`);
      } else if (activeCases <= 7) {
        score -= 10;
        reasons.push(`Busy (${activeCases} cases)`);
      } else {
        score -= 30;
        reasons.push(`Overloaded (${activeCases} cases)`);
      }

      // Factor 2: Expertise match (crime type)
      if (investigator.specializations?.includes(caseDoc.crimeType)) {
        score += 25;
        reasons.push(`Expertise in ${caseDoc.crimeType}`);
      }

      // Factor 3: Performance (closure rate)
      const totalAssigned = totalMap.get(invId) || 0;
      
      if (totalAssigned > 0) {
        const closedCases = closedMap.get(invId) || 0;
        const closureRate = closedCases / totalAssigned;
        
        if (closureRate >= 0.8) {
          score += 15;
          reasons.push(`High closure rate (${(closureRate * 100).toFixed(0)}%)`);
        } else if (closureRate >= 0.6) {
          score += 10;
          reasons.push(`Good closure rate (${(closureRate * 100).toFixed(0)}%)`);
        }
      }

      // Factor 4: Proximity to crime scene (if location available)
      if (caseDoc.location?.coordinates && investigator.lastKnownLocation) {
        const distance = calculateDistance(
          { lat: caseDoc.location.coordinates[1], lng: caseDoc.location.coordinates[0] },
          investigator.lastKnownLocation
        );
        
        if (distance < 2) {
          score += 15;
          reasons.push(`Very close (${distance.toFixed(1)} km)`);
        } else if (distance < 5) {
          score += 10;
          reasons.push(`Nearby (${distance.toFixed(1)} km)`);
        } else if (distance < 10) {
          score += 5;
          reasons.push(`Within range (${distance.toFixed(1)} km)`);
        }
      }

      // Factor 5: Availability (not on leave, not in active patrol)
      if (investigator.onLeave) {
        score -= 50;
        reasons.push('Currently on leave');
      }

      // Determine recommendation level
      let recommendation = 'not_recommended';
      if (score >= 120) {
        recommendation = 'highly_recommended';
      } else if (score >= 100) {
        recommendation = 'recommended';
      } else if (score >= 80) {
        recommendation = 'acceptable';
      }

      return {
        officer: {
          _id: investigator._id,
          fullName: investigator.fullName,
          badgeNumber: investigator.badgeNumber,
          role: investigator.role,
          rank: investigator.rank,
          avatar: investigator.avatar
        },
        score: Math.max(0, Math.min(150, score)), // Clamp between 0-150
        activeCases,
        recommendation,
        reasons: reasons.slice(0, 3) // Top 3 reasons
      };
    });

    // Sort by score (highest first)
    suggestions.sort((a, b) => b.score - a.score);

    // Return ALL eligible officers (sorted, highest-scoring first) so a
    // commander can still manually assign a specific officer who didn't make
    // the top recommendations (e.g., overloaded, off-duty, or low closure
    // rate). The frontend decides how many to show by default.
    return suggestions;
  } catch (error) {
    console.error('[Assignment Service] Error generating suggestions:', error);
    throw error;
  }
}

/**
 * Get station workload summary
 * @param {String} stationId - Station ID
 * @returns {Object} Workload summary
 */
async function getStationWorkload(stationId) {
  try {
    const investigators = await User.find({
      stationId,
      role: { $in: ['investigator', 'officer'] },
      status: 'active'
    }).select('_id fullName badgeNumber role').lean();

    if (investigators.length === 0) {
      return {
        stationId,
        totalOfficers: 0,
        availableOfficers: 0,
        busyOfficers: 0,
        overloadedOfficers: 0,
        totalActiveCases: 0,
        avgCasesPerOfficer: 0,
        officers: [],
        stationStatus: 'normal'
      };
    }

    // OPTIMIZED: Single aggregation query to get workload for all officers
    const investigatorIds = investigators.map(inv => inv._id);
    
    const workloadStats = await Case.aggregate([
      {
        $match: {
          assignedOfficerIds: { $in: investigatorIds },
          // Active workload = cases the officer is currently working on.
          // Excludes under_review/pending_closure (handed off) and
          // closed/rejected (finished) so the Officer Workload table
          // reflects real current load.
          status: { $in: ['assigned', 'investigating'] }
        }
      },
      { $unwind: '$assignedOfficerIds' },
      {
        $group: {
          _id: '$assignedOfficerIds',
          activeCases: { $sum: 1 }
        }
      }
    ]);

    // Create lookup map for O(1) access
    const workloadMap = new Map(
      workloadStats.map(item => [item._id.toString(), item.activeCases])
    );

    // Build workload data without additional queries
    const workloadData = investigators.map((inv) => {
      const activeCases = workloadMap.get(inv._id.toString()) || 0;

      let status = 'available';
      if (activeCases >= 10) status = 'overloaded';
      else if (activeCases >= 5) status = 'busy';
      else if (activeCases >= 3) status = 'moderate';

      return {
        officer: inv,
        activeCases,
        status
      };
    });

    // Calculate station summary
    const totalOfficers = workloadData.length;
    const availableOfficers = workloadData.filter(w => w.status === 'available').length;
    const busyOfficers = workloadData.filter(w => w.status === 'busy' || w.status === 'moderate').length;
    const overloadedOfficers = workloadData.filter(w => w.status === 'overloaded').length;
    const totalActiveCases = workloadData.reduce((sum, w) => sum + w.activeCases, 0);
    const avgCasesPerOfficer = totalOfficers > 0 ? (totalActiveCases / totalOfficers).toFixed(1) : 0;

    return {
      stationId,
      totalOfficers,
      availableOfficers,
      busyOfficers,
      overloadedOfficers,
      totalActiveCases,
      avgCasesPerOfficer,
      officers: workloadData,
      stationStatus: overloadedOfficers > totalOfficers * 0.5 ? 'overwhelmed' :
                     busyOfficers > totalOfficers * 0.7 ? 'busy' : 'normal'
    };
  } catch (error) {
    console.error('[Assignment Service] Error getting station workload:', error);
    throw error;
  }
}

module.exports = {
  getAssignmentSuggestions,
  getStationWorkload,
  calculateDistance
};
