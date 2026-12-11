FeatureScript 3132;
import(path : "onshape/std/geometry.fs", version : "3132.0");

annotation { "Default Units" : ["cubicMillimeter", "degree", "degreePerSecond", "hertz", "inchPerSecondSquared", "joule", "millimeter", "newton", "newtonMeter", "pound", "poundPerCubicInch", "poundPerSquareInch", "second", "squareMillimeter"] }
export function main()
{
    return build({});
}

export function build()
{
    return buildPrivate({});
}

export function build(configuration is map)
{
    return buildPrivate(configuration);
}

const buildPrivate = definePartStudio(function(context is Context, configuration is map, lookup is function)
    precondition
    {
    }
    {
        const id is Id = newId();
        annotation { 'unused' : true }
        var features = {};
        features.FgdKWmtIrV0dMsh_0 = function(id)
            {
                annotation { 'unused' : true }
                var features = features;
                if (true)
                {
                    {
                    }
                    annotation { "Feature Name" : "#_name" }
                    d321c197a842fc5f1a29e6621::v2565d082d3d8c8e592d34548::ec66db2b954da7f29d438195a::m47bccffc590fcc453c6e360f::myFeature(context, id + "FgdKWmtIrV0dMsh_0", { "shape" : d321c197a842fc5f1a29e6621::v2565d082d3d8c8e592d34548::ec66db2b954da7f29d438195a::m47bccffc590fcc453c6e360f::OriginType.Cube, "gLoc" : d321c197a842fc5f1a29e6621::v2565d082d3d8c8e592d34548::ec66db2b954da7f29d438195a::m47bccffc590fcc453c6e360f::GroundLocation.Top, "MCEnabled" : true, "AllFunctions" : true, "BELT3" : false, "BELT5" : false, "BELTRT25" : false, "CHAIN25" : false, "CHAIN35" : false, "GEAR20" : false, "GEAR32" : false, "AllVariables" : true, "BoltVariables" : false, "HeatsetInserts" : false, "FRCRelated" : false, "advOptions" : false, "locationOverride" : false, "shapeSize" : { 'value' : try(2 * inch), 'expression' : "2 in" }.value });
                }
            };
        try(features.FgdKWmtIrV0dMsh_0(id));
        features.FPJ4tCFIOekQE0J_1 = function(id)
            {
                annotation { 'unused' : true }
                var features = features;
                if (true)
                {
                    {
                    }
                    annotation { "Feature Name" : "Spur gear (#teeth teeth)" }
                    d5742c8cde4b06c68b362d748::v1db29081376c095cf10e2a3d::e01a666571e625f8b819fd75b::m51a90a6a7be5af507d9e2ebf::SpurGear(context, id + "FPJ4tCFIOekQE0J_1", { "center" : qUnion([]), "gearDepth" : { 'value' : try(5 * millimeter), 'expression' : "5 mm" }.value, "flipGear" : false, "symmetric" : false, "numTeeth" : { 'value' : try(roundWithinTolerance(25)), 'expression' : "25" }.value, "GearInputType" : d5742c8cde4b06c68b362d748::v1db29081376c095cf10e2a3d::e01a666571e625f8b819fd75b::m51a90a6a7be5af507d9e2ebf::GearInputType.MODULE, "module" : { 'value' : try(1 * millimeter), 'expression' : "1 mm" }.value, "diametralPitch" : { 'value' : try(25.400000000000002), 'expression' : "25.400000000000002" }.value, "circularPitch" : 3.141592653589793 * millimeter, "pitchCircleDiameter" : { 'value' : try(25 * millimeter), 'expression' : "25 mm" }.value, "pressureAngle" : { 'value' : try(20 * degree), 'expression' : "20 deg" }.value, "rootFillet" : d5742c8cde4b06c68b362d748::v1db29081376c095cf10e2a3d::e01a666571e625f8b819fd75b::m51a90a6a7be5af507d9e2ebf::RootFilletType.THIRD, "backlash" : { 'value' : try(0 * millimeter), 'expression' : "0 mm" }.value, "dedendumFactor" : d5742c8cde4b06c68b362d748::v1db29081376c095cf10e2a3d::e01a666571e625f8b819fd75b::m51a90a6a7be5af507d9e2ebf::DedendumFactor.D250, "offsetClearance" : { 'value' : try(0 * millimeter), 'expression' : "0 mm" }.value, "offsetDiameter" : { 'value' : try(0 * millimeter), 'expression' : "0 mm" }.value, "offsetAngle" : { 'value' : try(0 * degree), 'expression' : "0 deg" }.value, "helical" : false, "helixAngle" : { 'value' : try(15 * degree), 'expression' : "15 deg" }.value, "handedness" : d5742c8cde4b06c68b362d748::v1db29081376c095cf10e2a3d::e01a666571e625f8b819fd75b::m51a90a6a7be5af507d9e2ebf::HelixDirection.CW, "double" : false, "chamfer" : false, "chamferType" : d5742c8cde4b06c68b362d748::v1db29081376c095cf10e2a3d::e01a666571e625f8b819fd75b::m51a90a6a7be5af507d9e2ebf::GearChamferType.OFFSET_ANGLE, "width" : { 'value' : try(0.5 * millimeter), 'expression' : "0.5 mm" }.value, "width1" : { 'value' : try(0.5 * millimeter), 'expression' : "0.5 mm" }.value, "oppositeDirection" : false, "width2" : { 'value' : try(0.5 * millimeter), 'expression' : "0.5 mm" }.value, "angle" : { 'value' : try(60 * degree), 'expression' : "60 deg" }.value, "centerHole" : false, "centerHoleDia" : { 'value' : try(10 * millimeter), 'expression' : "10 mm" }.value, "key" : false, "keyWidth" : { 'value' : try(3 * millimeter), 'expression' : "3 mm" }.value, "keyHeight" : { 'value' : try(3 * millimeter), 'expression' : "3 mm" }.value });
                }
            };
        try(features.FPJ4tCFIOekQE0J_1(id));
        features.FLlSo1yef5Ra3W2_2 = function(id)
            {
                annotation { 'unused' : true }
                var features = features;
                if (true)
                {
                    {
                    }
                    annotation { "Feature Name" : "Isogrid Pattern 1" }
                    d95c00401c440b44ad8799ef5::v8c57684b10a0dd810f1a0877::e0d7c22c952c5c2ee2cfb1e43::maf876715f824ca3c49680165::myFeature(context, id + "FLlSo1yef5Ra3W2_2", { "regions" : qUnion([]), "bodies" : qUnion([]), "edgeDir" : qUnion([]), "depth" : { 'value' : try(25 * millimeter), 'expression' : "25 mm" }.value, "doHoles" : true, "holeDia" : { 'value' : try(0.196 * inch), 'expression' : "0.196 in" }.value, "dimLen" : { 'value' : try(25 * millimeter), 'expression' : "25 mm" }.value, "offsetUp" : false, "rib" : { 'value' : try(0.125 * inch), 'expression' : "0.125 in" }.value, "fillet" : { 'value' : try(0.125 * inch), 'expression' : "0.125 in" }.value, "angle" : { 'value' : try(30 * degree), 'expression' : "30 deg" }.value });
                }
            };
        try(features.FLlSo1yef5Ra3W2_2(id));
        features.Fhq776KokJerRmL_2 = function(id)
            {
                annotation { 'unused' : true }
                var features = features;
                if (true)
                {
                    {
                    }
                    annotation { "Feature Name" : "Motor Mounting 1" }
                    d95c00401c440b44ad8799ef5::v8c57684b10a0dd810f1a0877::ef7d2fd67eee8b713d4a91fb3::m868a58171558c9291f1d3ef8::motorMounting(context, id + "Fhq776KokJerRmL_2", { "origin" : qUnion([]), "pattern" : d95c00401c440b44ad8799ef5::v8c57684b10a0dd810f1a0877::ef7d2fd67eee8b713d4a91fb3::m868a58171558c9291f1d3ef8::MountingPattern.CIMLIKE, "overrideBoss" : false, "bossDia" : { 'value' : try(1.125 * inch), 'expression' : "1.125 in" }.value, "bossAdder" : { 'value' : try(0 * inch), 'expression' : "0 in" }.value, "numHoles" : d95c00401c440b44ad8799ef5::v8c57684b10a0dd810f1a0877::ef7d2fd67eee8b713d4a91fb3::m868a58171558c9291f1d3ef8::NumHoles.TWO, "ventHoles" : false, "clock" : { 'value' : try(30 * degree), 'expression' : "30 deg" }.value, "angleRef" : qUnion([]), "merge" : qUnion([]), "flipExtrude" : false });
                }
            };
        try(features.Fhq776KokJerRmL_2(id));
        features.FdsHHZsgvPd4jXy_2 = function(id)
            {
                annotation { 'unused' : true }
                var features = features;
                if (true)
                {
                    {
                    }
                    annotation { "Feature Name" : "3D Printed 1" }
                    d95c00401c440b44ad8799ef5::v8c57684b10a0dd810f1a0877::e4490f033b69821f5722cc71d::m8397691e012d3d9397893482::myFeature(context, id + "FdsHHZsgvPd4jXy_2", { "parts" : qUnion([]), "material" : d95c00401c440b44ad8799ef5::v8c57684b10a0dd810f1a0877::e4490f033b69821f5722cc71d::m8397691e012d3d9397893482::MATERIAL.PLA, "infill" : { 'value' : try(67), 'expression' : "67" }.value, "wallThickness" : { 'value' : try(1.2 * millimeter), 'expression' : "1.2 mm" }.value, "walls" : { 'value' : try(roundWithinTolerance(6)), 'expression' : "6" }.value });
                }
            };
        try(features.FdsHHZsgvPd4jXy_2(id));
        features.FWsEW79cf4f9DuB_2 = function(id)
            {
                annotation { 'unused' : true }
                var features = features;
                if (true)
                {
                    {
                    }
                    annotation { "Feature Name" : "Fillet All Edges 1" }
                    d95c00401c440b44ad8799ef5::v8c57684b10a0dd810f1a0877::ebe51a7d601bee5eb80c431ad::m5a5e2e69209d5792e6d77f2c::myFeature(context, id + "FWsEW79cf4f9DuB_2", { "origin" : qUnion([]), "radius" : { 'value' : try(3 * millimeter), 'expression' : "3 mm" }.value, "exclusions" : qUnion([]) });
                }
            };
        try(features.FWsEW79cf4f9DuB_2(id));
        features.FHkw8K1rjnaB0Yn_2 = function(id)
            {
                annotation { 'unused' : true }
                var features = features;
                if (true)
                {
                    {
                    }
                    annotation { "Feature Name" : "Tube Converter 1" }
                    d95c00401c440b44ad8799ef5::v8c57684b10a0dd810f1a0877::e7f62400703032fab9a7a3320::mfd1a825a7ff078f0d72ff512::myFeature(context, id + "FHkw8K1rjnaB0Yn_2", { "body" : qUnion([]), "wall" : { 'value' : try(0.125 * inch), 'expression' : "0.125 in" }.value, "do_holes" : true, "directionHint" : qUnion([]), "excRegions" : qUnion([]), "TwoInStyle" : d95c00401c440b44ad8799ef5::v8c57684b10a0dd810f1a0877::e7f62400703032fab9a7a3320::mfd1a825a7ff078f0d72ff512::TwoInStyle.CITRUS, "OneInStyle" : d95c00401c440b44ad8799ef5::v8c57684b10a0dd810f1a0877::e7f62400703032fab9a7a3320::mfd1a825a7ff078f0d72ff512::OneInStyle.ONEROW, "mike" : false, "holeSpacing" : { 'value' : try(0.5 * inch), 'expression' : "0.5 in" }.value, "rowDist" : { 'value' : try(1 * inch), 'expression' : "1 in" }.value, "myHoleSize" : { 'value' : try(0.196 * inch), 'expression' : "0.196 in" }.value, "holeMargin" : { 'value' : try(0 * inch), 'expression' : "0 in" }.value, "patternBase" : d95c00401c440b44ad8799ef5::v8c57684b10a0dd810f1a0877::e7f62400703032fab9a7a3320::mfd1a825a7ff078f0d72ff512::PatternBase.CENTERED, "fixedFace" : qUnion([]), "patternOfs" : { 'value' : try(0 * inch), 'expression' : "0 in" }.value, "marginOffset" : { 'value' : try(0 * inch), 'expression' : "0 in" }.value, "maxStyle" : d95c00401c440b44ad8799ef5::v8c57684b10a0dd810f1a0877::e7f62400703032fab9a7a3320::mfd1a825a7ff078f0d72ff512::MAXStyle.NORMAL, "is_custom_name" : false, "custom_name" : "", "is_metric_name" : false });
                }
            };
        try(features.FHkw8K1rjnaB0Yn_2(id));
        features.FPxASjvvEuFVfVO_2 = function(id)
            {
                annotation { 'unused' : true }
                var features = features;
                if (true)
                {
                    {
                    }
                    annotation { "Feature Name" : "Extrude Individual 1" }
                    d95c00401c440b44ad8799ef5::v8c57684b10a0dd810f1a0877::ef59ee8c28530122eb7fa9f5c::m5acc029a93c1a4d17f95a726::extrudeIndividual(context, id + "FPxASjvvEuFVfVO_2", { "sketchRegions" : qUnion([]), "endType" : d95c00401c440b44ad8799ef5::v8c57684b10a0dd810f1a0877::ef59ee8c28530122eb7fa9f5c::m5acc029a93c1a4d17f95a726::EndType.BLIND, "depth" : { 'value' : try(25 * millimeter), 'expression' : "25 mm" }.value, "endQuery" : qUnion([]), "flip" : false });
                }
            };
        try(features.FPxASjvvEuFVfVO_2(id));
        features.Fskqfmqrh063c5N_2 = function(id)
            {
                annotation { 'unused' : true }
                var features = features;
                if (true)
                {
                    {
                    }
                    annotation { "Feature Name" : "ElectricalChannel 1" }
                    d25f309aba22b9028cf698573::v1eceb96c7aa4f156a66be90e::e87b5715289c87f41d43222be::m53557624bb7076be7ff541af::makeChannel(context, id + "Fskqfmqrh063c5N_2", { "channels" : [] });
                }
            };
        try(features.Fskqfmqrh063c5N_2(id));
        return context;
    }, millimeter, {});
